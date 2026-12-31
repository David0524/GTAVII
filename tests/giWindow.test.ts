import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { groundAt, LAYER_BYTES, SKY_BYTES } from '../src/render/gi/format';
import { atlasOf, relight, sampleAtlas } from '../src/render/gi/relight';
import { closeFace, DayEye, shadeStops, sunAhead } from '../src/render/dayEye';
import { LightFile } from '../src/render/gi/unpack';
import { blend, BOXES, eyeStops, fillBoxes, hasLight, latticeOf, Lead, nightStops, placeAt, RADIUS, refineWalls, sampleBox, sampleGround, TEX, type Block, type BoxName } from '../src/render/gi/window';

const open = async (f: string, m: number) => { const b = fs.readFileSync(`public/data/gi/${f}`); return LightFile.open(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, m); };
const block = (f: LightFile): Block => ({ header: f.header, rec: f.rec, ground: f.ground });
const N = 720, L = { sky: [1.1, 1.2, 1.3], fill: [0.4, 0.4, 0.4], ground: [0.2, 0.2, 0.2], sun: [4, 3.8, 3.5], minutes: N, lamps: 0 } as never;
const fine = await open('madison.bin', N), low = await open('madison.low.bin', N), src: Record<BoxName, Block[]> = { near: [block(fine)], far: [block(low)], walls: [block(fine)], high: [block(low)] }, size = TEX.w * TEX.h * TEX.d * 4;
const pts: number[][] = []; for (let x = -60; x < 90; x += 7.3) for (let z = -120; z < 60; z += 8.7) pts.push([x, z]);

test('the boxes give what the one-block volume gives, wherever they stand', () => {
  const h = fine.header, at = atlasOf(h.grids), one = new Uint8Array(at.width * at.height * at.depth * 4), share = relight(h, fine.rec, at, L, one);
  for (const [cx, cz] of [[0, -40], [40, -10], [-31, -90]]) {
    const t = new Uint8Array(size), s = fillBoxes(src, placeAt(cx, cz), L, t).sunShare, [bx, bz] = placeAt(cx, cz).near, pin = pts.filter(([x, z]) => x > bx + 2 && x < bx + 254 && z > bz + 2 && z < bz + 254); assert.ok(pin.length > 200); assert.ok(Math.abs(s - share) < 0.1, `sun share ${s} ${share}`);
    for (const [x, z] of pin) for (const n of [[0, 1, 0], [1, 0, 0]]) {
      assert.ok(Math.abs(sampleGround(t, BOXES.near, x, z) - groundAt(h.grids[0], fine.ground, x, z)) < 1e-6);
      for (const [v, B, y] of [[0, BOXES.near, 1.4], [1, BOXES.walls, 21]] as const) { const a = sampleBox(t, B, x, y, z, n)[1], b = sampleAtlas(h, at, one, v, [x, y, z], n)[1]; assert.ok(Math.abs(a - b) < 0.04 * b + 0.004, `${B.name} at ${x},${z}: ${a} ${b}`); } // (dithered differently: a step either way)
    }
  }
});
test('a move leaves every texel that stays inside as it was, the repeated edge included', () => {
  const A = new Uint8Array(size), B = new Uint8Array(size), p = placeAt(0, -40), q = placeAt(32, -72); fillBoxes(src, p, L, A); fillBoxes(src, q, L, B); let changed = 0, kept = 0;
  for (const name of ['near', 'far', 'walls', 'high'] as const) { const b = BOXES[name], [nx, ny, nz] = b.dims, m = (v: number, n: number) => ((v % n) + n) % n;
    for (let k = q[name][1]; k < q[name][1] + nz; k++) for (let i = q[name][0]; i < q[name][0] + nx; i++) {
      if (i < p[name][0] || i >= p[name][0] + nx || k < p[name][1] || k >= p[name][1] + nz) continue; kept++;
      const tx = m(i, nx), tz = m(k, nz); for (const [X, Z] of [[tx, tz], [tx || nx, tz], [tx, tz || nz]]) for (let y = 0; y < ny; y += 3) { const o = (((b.base[2] + Z) * TEX.h + b.base[1] + y) * TEX.w + b.base[0] + X) * 4; for (let e = 0; e < 4; e++) if (A[o + e] !== B[o + e]) changed++; }
    } }
  assert.equal(changed, 0); assert.ok(kept > 60000);
});
test('the far box agrees with the near one on the level of a street', () => {
  const t = new Uint8Array(size); fillBoxes(src, placeAt(0, -40), L, t); const d = pts.map(([x, z]) => Math.log2((sampleBox(t, BOXES.far, x, 1.4, z, [0, 1, 0])[1] + 0.01) / (sampleBox(t, BOXES.near, x, 1.4, z, [0, 1, 0])[1] + 0.01))).sort((a, b) => a - b);
  assert.ok(Math.abs(d[d.length >> 1]) < 0.1, `median ${d[d.length >> 1]} stops`);
});
test('boxes do not overlap in the texture', () => {
  const use = new Uint8Array(TEX.w * TEX.h * TEX.d); let clash = 0;
  for (const b of Object.values(BOXES)) for (let c = 0; c < 3; c++) for (let z = 0; z <= b.dims[2]; z++) for (let y = 0; y < b.dims[1]; y++) for (let x = 0; x <= b.dims[0]; x++) { const X = b.base[0] + c * b.step[0] + x, Y = b.base[1] + c * b.step[1] + y, Z = b.base[2] + c * b.step[2] + z; assert.ok(X < TEX.w && Y < TEX.h && Z < TEX.d); const o = (Z * TEX.h + Y) * TEX.w + X; if (use[o]++) clash++; }
  assert.equal(clash, 0); assert.equal(latticeOf(-134, 4), -34);
});
test('two halves of a block side by side give the whole one: no seam, no fade between them; a lone edge fades out', () => {
  const cut = (x0: number, x1: number): Block => { // the street grid's columns x0..x1 as a block of its own
    const h = fine.header, g = h.grids[0], [nx, ny, nz] = g.dims, r = fine.rec[0], w = x1 - x0, mask = new Uint8Array(Math.ceil((w * ny * nz) / 8)), at: number[] = []; let n = 0, q = 0;
    for (let k = 0, p = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, p++) { const s = (r.mask[p >> 3] >> (p & 7)) & 1; if (i >= x0 && i < x1) { if (s) { mask[q >> 3] |= 1 << (q & 7); at.push(n); } q++; } if (s) n++; }
    const pick = (d: Uint8Array | null, st: number) => { if (!d) return null; const o = new Uint8Array(at.length * st); at.forEach((a, i) => { for (let c = 0; c < st; c++) o[i * st + c] = d[a * st + c]; }); return o; };
    const gr = new Uint8Array(w * nz); for (let k = 0; k < nz; k++) for (let i = 0; i < w; i++) gr[k * w + i] = fine.ground[k * nx + x0 + i];
    return { header: { ...h, grids: [{ ...g, origin: [g.origin[0] + x0, g.origin[1], g.origin[2]], dims: [w, ny, nz] }, h.grids[1]] }, rec: [{ mask, sky: pick(r.sky, SKY_BYTES)!, layers: r.layers.map((l) => pick(l, LAYER_BYTES)) }, fine.rec[1]], ground: gr };
  };
  const A = new Uint8Array(size), B = new Uint8Array(size), p = placeAt(0, -40), none = { far: [], walls: [], high: [] }; fillBoxes({ near: [block(fine)], ...none }, p, L, A); fillBoxes({ near: [cut(0, 150), cut(150, 320)], ...none }, p, L, B);
  let d = 0; for (let i = 0; i < size; i++) if (A[i] !== B[i]) d++; assert.equal(d, 0);
  const C = new Uint8Array(size); fillBoxes({ near: [cut(0, 150)], ...none }, p, L, C); const cov = (x: number) => C[(((((-40 % 256) + 256) % 256) * TEX.h + TEX.groundNear) * TEX.w + ((x % 256) + 256) % 256) * 4 + 1];
  assert.equal(cov(-10), 255); assert.ok(cov(9) > 0 && cov(9) < 200, `${cov(9)}`); assert.equal(cov(20), 0);
});
test('a full file blends in: the far box keeps its light, near columns appear by coverage alone', () => {
  const p = placeAt(0, -40), from = new Uint8Array(size), to = new Uint8Array(size), f = refineWalls(block(low)); fillBoxes({ near: [], far: [block(low)], walls: [f], high: [] }, p, L, from); fillBoxes({ near: [block(fine)], far: [block(low)], walls: [block(fine), f], high: [] }, p, L, to);
  const full = to.slice(), g = (x: number, z: number, t: Uint8Array) => sampleBox(t, BOXES.walls, x, 21, z, [1, 0, 0])[1]; blend(from, to, 0.5);
  for (const [x, z] of [[-40, -30], [10, -60], [60, -90]]) { const a = g(x, z, from), b = g(x, z, full), c = g(x, z, to); assert.ok(Math.abs(Math.log2(a / b)) < 0.6, `coarse walls ${a} against ${b}`); assert.ok(c > Math.min(a, b) * 0.94 && c < Math.max(a, b) * 1.06); assert.ok(Math.abs(sampleBox(to, BOXES.near, x, 1.4, z, [0, 1, 0])[1] - sampleBox(full, BOXES.near, x, 1.4, z, [0, 1, 0])[1]) < 1e-6); }
  assert.equal(to[(((((-40 % 256) + 256) % 256) * TEX.h + TEX.groundNear) * TEX.w + 5) * 4 + 1], 128);
});
test('beyond the walls box the 8 m walls agree with the 4 m ones; every box holds its radius with a move under way', () => {
  const t = new Uint8Array(size); fillBoxes(src, placeAt(0, -40), L, t); const d = pts.map(([x, z]) => Math.log2((sampleBox(t, BOXES.high, x, 24, z, [1, 0, 0])[1] + 0.01) / (sampleBox(t, BOXES.walls, x, 24, z, [1, 0, 0])[1] + 0.01))).sort((a, b) => a - b);
  assert.ok(Math.abs(d[d.length >> 1]) < 0.15, `median ${d[d.length >> 1]} stops`);
  for (const n of Object.keys(RADIUS) as BoxName[]) assert.ok(RADIUS[n] <= (BOXES[n].dims[0] * BOXES[n].cell[0]) / 2 - 54, n);
});
test('driving, braking and turning at up to 80 km/h, the boxes always hold what is used of them', () => {
  const l = new Lead(), dt = 1 / 60, took = Math.round((0.6 + 451 / 7 / 60) * 60); let x = 0, z = 0, place = placeAt(0, 0), next: ReturnType<typeof placeAt> | null = null, left = 0, worst = 1e9; l.move(0, 0, 0);
  for (let f = 0; f < 60 * 60; f++) { // a minute: up to speed, a hard stop, a right turn, and back
    const t = f * dt, v = t < 5 ? t * 4.4 : t < 20 ? 22.2 : t < 22 ? 22.2 * (22 - t) / 2 : t < 25 ? 0 : Math.min(22.2, (t - 25) * 4.4), a = t < 30 ? 0 : t < 32 ? ((t - 30) / 2) * Math.PI / 2 : t < 45 ? Math.PI / 2 : Math.PI;
    x += Math.sin(a) * v * dt; z -= Math.cos(a) * v * dt; assert.equal(l.move(x, z, dt), false);
    const [ax, az] = l.at(took / 60); if (next) { if (--left <= 0) { place = next; next = null; } } else if (Math.max(Math.abs(ax - (place.near[0] + 128)), Math.abs(az - (place.near[1] + 128))) > 24) { next = placeAt(ax, az); left = took; }
    const p = next ?? place, o = [Math.max(place.near[0], p.near[0]), Math.max(place.near[1], p.near[1]), Math.min(place.near[0], p.near[0]) + 256, Math.min(place.near[1], p.near[1]) + 256]; worst = Math.min(worst, x - o[0], z - o[1], o[2] - x, o[3] - z);
  }
  assert.ok(worst > RADIUS.near, `held only ${worst.toFixed(0)} m`); assert.equal(l.move(x + 500, z, dt), true); assert.deepEqual([l.vx, l.vz], [0, 0]);
});

test('eye adaptation: next to nothing in the open, up to its limit in a deep street, and a view that runs into a building stops at the wall', () => {
  const t = new Uint8Array(size), day = { ...(L as object), sky: [1, 1.1, 1.3], sun: [0, 0, 0] } as never, at = placeAt(0, -40), { open } = fillBoxes(src, at, day, t), e = (x: number, z: number, max = 1) => eyeStops(t, open, at, [[x, groundAt(fine.header.grids[0], fine.ground, x, z) + 1.6, z]], day, max);
  assert.ok(e(-10, -60) < 0.35, `open crossing ${e(-10, -60)}`); assert.ok(e(-40, -18) > e(-10, -60)); for (const [x, z] of pts) { const v = e(x, z, 0.3); assert.ok(v >= 0 && v <= 0.3); }
  const g = groundAt(fine.header.grids[0], fine.ground, -30, -18) + 1.6; assert.equal(eyeStops(t, new Uint8Array(open.length), at, [[-30, g, -18]], day, 1), 0); // (nothing open: no opinion)
});
test('a blackout takes lamp and window light out of its zone alone, softly over the border, and leaves the sky', () => {
  const N0 = { sky: [0.01, 0.01, 0.012], fill: [0.1, 0.1, 0.1], ground: [0.1, 0.1, 0.1], sun: [0, 0, 0], minutes: 1310, lamps: 0.33, shops: 2 }, rect: [number, number, number, number] = [-128, -128, 0, 128], p = placeAt(0, -40);
  const go = (o: object) => { const t = new Uint8Array(size); fillBoxes(src, p, { ...N0, ...o } as never, t); return t; }, at = (t: Uint8Array, x: number, z: number) => sampleBox(t, BOXES.near, x, 1.4, z, [0, 1, 0])[1];
  const on = go({}), off = go({ dark: [{ rect, level: 0 }] }), none = go({ lamps: 0, shops: 0 }); let inZone = 0, out = 0, lit = 0;
  for (const [x, z] of pts) { if (z < -100 || z > 60) continue; if (x < -8) { inZone++; assert.ok(Math.abs(at(off, x, z) - at(none, x, z)) < 0.02 * at(none, x, z) + 1e-3); if (at(on, x, z) > at(none, x, z) * 1.5) lit++; } else if (x > 8) { out++; assert.equal(at(off, x, z), at(on, x, z)); } }
  assert.ok(inZone > 50 && out > 50 && lit > 20, `${inZone} ${out} ${lit}`);
});
test('the eye does not open for streets without a bake, and does for a baked one without light', () => {
  const night = { ...(L as object), sky: [0.001, 0.001, 0.001], sun: [0, 0, 0], lamps: 0 } as never, p = placeAt(0, -40), t = new Uint8Array(size), at = [[0, 5, -40], [3, 5, -40]], none = new Uint8Array(size);
  fillBoxes(src, p, night, t); assert.ok(hasLight(t, BOXES.near, 0, -40) && !hasLight(none, BOXES.near, 0, -40)); assert.ok(nightStops(t, p, at, [], 1) > 1); assert.equal(nightStops(none, p, at, [], 1), 0);
});
test('the eye by day: a stop more over shaded ground, as before over sunlit, little in the evening, half under a high sun, nothing under cloud', () => {
  const near = (a: number, b: number, d: number) => assert.ok(Math.abs(a - b) <= d, `${a} ${b}`);
  near(shadeStops(0, 24, 0), 1, 0.02); assert.equal(shadeStops(1, 24, 0), 0); assert.ok(shadeStops(0, 8.5, 0) <= 0.55 && shadeStops(0, 8.5, 0) > 0.2); near(shadeStops(0, 70, 0), 0.4, 0.03); assert.equal(shadeStops(0, 24, 1), 0); near(shadeStops(0.5, 24, 0), 0.5, 0.02);
  const level = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 5, 0, 1]; assert.equal(sunAhead(level, 0, 0, () => 0, (_x, _y, z) => z > -20), 0.5); assert.equal(sunAhead([1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 5, 0, 1], 0, 0, () => 0, () => true), null);
  const e = new DayEye(); let was = 1, most = 0; for (let t = 0; t < 180; t++) { const v = e.update(level, true, 24, 0, 0, 1 / 60, () => 0, () => false); most = Math.max(most, Math.log2(v / was)); was = v; } near(Math.log2(was), 1 - Math.exp(-3), 0.05); assert.ok(most < 0.03, 'no jump in a frame');
  assert.equal(new DayEye().update(level, true, 24, 0, 1, 1, () => 0, () => false), 1);
});
test('the close face: the nearest one on screen; nobody behind the lens or at the picture edge', () => {
  const vp = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, -1.6, 0, 0], eye = { x: 0, y: 1.6, z: 0 }, at = (x: number, z: number) => ({ x, y: 0, z }); // looks along -z, 90 degrees
  const f = closeFace([at(0, -2), at(0.1, -1), at(0, 1), at(1.2, -1.2)], eye, vp, 1)!; assert.equal(f.p[2], -1); assert.ok(Math.abs(f.share - 0.119) < 0.002); assert.equal(closeFace([at(0, 1), at(1.2, -1.2)], eye, vp, 1), null);
});
