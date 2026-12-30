import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeChannel, encodeChannel } from '../src/render/gi/codec';
import { groundAt, groundCode, groundOf, packGround, unpackGround, fromDiff, toDiff, encodeLayer, encodeSky, LAYER_BYTES, packBits, probeCount, SKY_BYTES, sunBlend, type GiHeader } from '../src/render/gi/format';
import { BACK, atlasOf, pack, relight, unpackE, sampleAtlas, spread, writeGround, type GiLight, type GiRecords } from '../src/render/gi/relight';
import { buildBvh, Tracer } from '../tools/gi/bvh';
import { makeTable, surfelLookup } from '../tools/gi/surfels';
import { splice, unbake } from '../tools/gi/patch.mts';
import { encodeFile } from '../tools/gi/encode.mts';
import { affected, differences } from '../tools/gi/rebake.mts';
import { shopNight, spillOf } from '../tools/gi/scene.mts';
import { areaLight, kelvin } from '../tools/gi/lights.mts';
import { listed, litPanels, tubeLumens } from '../tools/gi/signLights.mts';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const H = (keys = [600, 900]): GiHeader => ({ magic: 'T74GI4', block: 't', seed: 1, date: '1974-06-21', sunKeys: keys, grids: [{ origin: [0, 0, 0], cell: [1, 1, 1], dims: [5, 3, 6] }, { origin: [0, 3, 0], cell: [4, 4, 4], dims: [2, 2, 2] }], layers: [{ name: 'skyB', peak: 0.2 }, { name: 'sun0', peak: 0.4 }, { name: 'sun1', peak: 0.4 }, { name: 'lamps', peak: 1 }] });
/** every probe the same: open sky from above (a = b.y = 0.5), sun0 bounce from below, sun1 from +x */
function flat(h: GiHeader, seen = 1): GiRecords {
  return h.grids.map((g) => {
    const n = probeCount(g), sky = new Uint8Array(n * SKY_BYTES), layers = h.layers.map(() => new Uint8Array(n * LAYER_BYTES));
    for (let p = 0; p < n; p++) { encodeSky(0.5, 0, 0.5, 0, 0, 0, sky, p * SKY_BYTES); encodeLayer([0.2, 0.1, 0.05], 0, [0, -0.11, 0], 0, 0, 0, 0.4, layers[1], p * LAYER_BYTES); encodeLayer([0.1, 0.1, 0.1], 0, [0.1, 0, 0], 0, 0, 0, 0.4, layers[2], p * LAYER_BYTES); }
    return { mask: packBits(new Uint8Array(n).fill(seen)), sky, layers };
  });
}
const L = (o: Partial<GiLight> = {}): GiLight => ({ sky: [1, 1.2, 1.5], fill: [1, 1.2, 1.5], ground: [0.5, 0.4, 0.3], sun: [0, 0, 0], minutes: 600, lamps: 0, ...o });
const lit = (h: GiHeader, r: GiRecords, l: GiLight) => { const at = atlasOf(h.grids), t = new Uint8Array(at.width * at.height * at.depth * 4); relight(h, r, at, l, t); return (level: number, p: number[], n: number[]) => sampleAtlas(h, at, t, level, p, n); };
const near = (a: number, b: number, tol: number, m = '') => assert.ok(Math.abs(a - b) <= tol, `${m} ${a} vs ${b}`);

test('an open level surface gets exactly the sky fill it had from the hemisphere light, a soffit next to nothing', () => {
  const f = lit(H(), flat(H()), L());
  for (const level of [0, 1]) { const up = f(level, [2.3, 1, 3.1], [0, 1, 0]); [1, 1.2, 1.5].forEach((v, c) => near(up[c], v, v * 0.04)); assert.ok(f(level, [2, 1, 3], [0, -1, 0])[1] < BACK * 1.2 * 0.6); }
});
test('sun bounce follows the keyframes: the first alone, then half and half', () => {
  const h = H(), a = lit(h, flat(h), L({ sky: [0, 0, 0], sun: [3, 3, 3] }))(0, [2, 1, 2], [0, -1, 0]), b = lit(h, flat(h), L({ sky: [0, 0, 0], sun: [3, 3, 3], minutes: 750 }))(0, [2, 1, 2], [1, 0, 0]);
  near(a[0], 3 * 0.2 * (1 + 0.11 / (0.2 * 0.2126 + 0.1 * 0.7152 + 0.05 * 0.0722)), 0.08); near(b[1], 1.5 * 0.1 + 1.5 * 0.2, 0.03);
  assert.deepEqual(sunBlend([1, 2, 4], 3), { i: 1, j: 2, t: 0.5 }); assert.deepEqual(sunBlend([1, 2, 4], 9), { i: 2, j: 2, t: 0 });
});
test('probes shut inside buildings keep the hemisphere fill, so people indoors are lit as before', () => {
  const h = H(), f = lit(h, flat(h, 0), L({ sun: [3, 3, 3] })), up = f(0, [2, 1, 2], [0, 1, 0]), down = f(0, [2, 1, 2], [0, -1, 0]);
  near(up[0], 1, 0.05); near(down[0], 0.5, 0.05); near(down[2], 0.3, 0.05);
});
test('night light keeps fine steps: levels 100x under noon still come back within 5%', () => {
  const f = lit(H(), flat(H()), L({ sky: [0.02, 0.02, 0.02] })); near(f(0, [2.5, 1.5, 2.5], [0, 1, 0])[1], 0.02, 0.001);
});
test('the night sky fill fades with height and leaves the street alone; the lamps do not fade', () => {
  const h = H(); h.grids[1] = { origin: [0, 0, 0], cell: [4, 20, 4], dims: [2, 5, 2] };
  const f = lit(h, flat(h), L({ skyFade: 0.9 })), up = (y: number) => f(1, [2, y, 2], [0, 1, 0])[1];
  near(up(0), 1.2, 0.05); near(up(80), 0.12, 0.01); assert.ok(up(40) < up(20) && up(20) < up(0));
});
test('codec: smooth light survives, unreachable probes cost nothing and do no harm, big jumps use the escape', () => {
  const d = [9, 5, 11], n = 9 * 5 * 11, v = new Uint8Array(n); for (let p = 0; p < n; p++) v[p] = p % 9 > 6 ? 250 : 60 + (p % 9) * 6;
  const e = encodeChannel(d, (p) => (p % 9 === 8 ? NaN : v[p]), 0.5), out = new Uint8Array(n * 2), end = decodeChannel(d, e, 0, 0.5, out, 2, 1);
  assert.equal(end, e.length); for (let p = 0; p < n; p++) if (p % 9 !== 8) near(out[p * 2 + 1], v[p], 5, `probe ${p}`);
});
test('bvh finds the same nearest hit as testing every triangle', () => {
  let s = 7; const r = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }, n = 400, P = new Float32Array(n * 9).map((_, i) => (i % 9 < 3 ? 0 : (r() - 0.5) * 2)), I = new Uint32Array(n * 3).map((_, i) => i);
  for (let t = 0; t < n; t++) { const c = [r() * 10, r() * 10, r() * 10]; for (let k = 0; k < 9; k++) P[t * 9 + k] += c[k % 3]; }
  const all = new Tracer(buildBvh(P, I)), one = Array.from({ length: n }, (_, t) => new Tracer(buildBvh(P.subarray(t * 9, t * 9 + 9), new Uint32Array([0, 1, 2]))));
  for (let k = 0; k < 200; k++) {
    const o = [r() * 10, r() * 10, r() * 10], a = r() * 6.28, y = r() * 2 - 1, q = Math.sqrt(1 - y * y), D = [q * Math.cos(a), y, q * Math.sin(a)]; let best = Infinity, id = -1;
    one.forEach((x, t) => { if (x.closest(o[0], o[1], o[2], D[0], D[1], D[2]) >= 0 && x.t < best) { best = x.t; id = t; } });
    assert.equal(all.closest(o[0], o[1], o[2], D[0], D[1], D[2]), id);
  }
});
test('surfels: both sides of a wall on a cell border are different cells, one side is always the same one', () => {
  const t = makeTable(8, [-10, 10, -10, 10, 14]), a = surfelLookup(t, 2, 1.5, 0.5, 1, 0, 0, false, 0), b = surfelLookup(t, 2, 1.5, 0.5, -1, 0, 0, false, 1);
  assert.equal(a, 0); assert.equal(b, 1); for (const e of [-1e-5, 1e-5]) assert.equal(surfelLookup(t, 2 + e, 1.5, 0.5, 1, 0, 0, false), 0); assert.equal(surfelLookup(t, 7, 1.5, 0.5, 1, 0, 0, false), -4);
});
test('the light node adds no varying: garments sit at the WebGPU limit of 16 fragment inputs', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/render/gi/BakedLight.ts', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  for (const bad of ['normalWorldGeometry', 'attribute(', 'varying', 'uv(']) assert.ok(!src.includes(bad), `BakedLight.ts uses ${bad}`);
  assert.ok(!/positionWorld/.test(src.slice(src.indexOf('  irradiance()'), src.indexOf('  private now()'))), 'the light reads position from positionView');
});
test('contact shade: a turned car covers its own outline, far movers are left out, count follows', async () => {
  const T = await import('three/webgpu'), { ContactShade } = await import('../src/render/gi/ContactShade'), c = new ContactShade(), cam = new T.PerspectiveCamera(), m = new T.Matrix4();
  c.begin(cam); c.car({ x: 3, y: 0, z: -5, yaw: Math.PI / 2 }, 5.4, 2); c.person({ x: 1, y: 0, z: 2 }); c.person({ x: 90, y: 0, z: 0 }); c.end();
  assert.equal(c.mesh.count, 2); c.mesh.getMatrixAt(0, m); const nose = new T.Vector3(0, 0, -1).applyMatrix4(m), want = new T.Vector3(0, 0, -(2.7 + 0.35)).applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2);
  near(nose.x - 3, want.x, 1e-4); near(nose.z + 5, want.z, 1e-4); c.begin(cam); c.end(); assert.equal(c.mesh.visible, false);
});
test('the coarse boot light spreads over the fine texture: same level, shut-in probes left out, fine masks', () => {
  const c = H(), f: GiHeader = { ...c, grids: [{ origin: [-0.25, 0, -0.25], cell: [0.5, 0.5, 0.5], dims: [9, 5, 11] }, { origin: [0, 3, 0], cell: [2, 2, 2], dims: [3, 3, 3] }] };
  const r = flat(c), ac = atlasOf(c.grids), af = atlasOf(f.grids), t = new Uint8Array(ac.width * ac.height * ac.depth * 4), o = new Uint8Array(af.width * af.height * af.depth * 4);
  r[0].mask[0] &= ~2; // probe 1 is inside a wall, and lit wrongly
  const l = L({ fill: [90, 90, 90], ground: [90, 90, 90] }); relight(c, r, ac, l, t); const m = spread(c.grids, ac, t, r.map((x) => x.mask), f.grids, af, o);
  for (const p of [[0.9, 0.3, 0.2], [2.2, 1.4, 3.1], [3.9, 1.9, 4.6]]) { const up = sampleAtlas(f, af, o, 0, p, [0, 1, 0]); [1, 1.2, 1.5].forEach((v, e) => near(up[e], v, v * 0.06, `at ${p}`)); }
  assert.equal(m[0].length, Math.ceil((9 * 5 * 11) / 8)); assert.ok(m[0][0] & 1);
});
test('red and blue stored against green come back exactly, for any lamp colour; rounding green keeps the hue', () => {
  const u = new Uint8Array([255, 190, 114, 1, 2, 3, 7, 8, 20, 24, 22, 4, 5, 6, 7, 8]), v = fromDiff(toDiff(u.slice())); assert.deepEqual([...v], [...u]);
  const d = toDiff(u.slice()); d[9] += 2; const w = fromDiff(d); assert.deepEqual([w[8] - w[9], w[10] - w[9]], [-4, -2]);
});
test('grids stand on the ground: heights survive the file to 1/16 m, the texture row matches the CPU lookup, slopes included', () => {
  const g = H().grids[0], at = atlasOf(H().grids), code = new Uint8Array(g.dims[0] * g.dims[2]).map((_, i) => groundCode(-10.9 + (i % 5) * 0.7 + Math.floor(i / 5) * 3));
  assert.deepEqual(unpackGround(packGround(code)), code); near(groundOf(groundCode(11.97)), 11.97, 0.0626); near(groundOf(groundCode(-10.9)), -10.9, 0.0626);
  near(groundAt(g, code, 2.5, 3), (groundOf(code[17]) + groundOf(code[18])) / 2, 1e-6);
  const t = new Uint8Array(at.width * at.height * at.depth * 4); writeGround(g, at, code, t);
  for (const [i, k] of [[0, 0], [4, 5], [2, 3]]) assert.equal(t[((k * at.height + at.ground) * at.width + i) * 4], code[k * 5 + i]);
  assert.ok(at.ground >= 3 * g.dims[1], 'the row is clear of the light');
});
test('relight reports the sun share a cloud can take: none at night, all of it with the sky off, in between by day', () => {
  const h = H(), at = atlasOf(h.grids), go = (o: Partial<GiLight>) => relight(h, flat(h), at, L(o), new Uint8Array(at.width * at.height * at.depth * 4));
  assert.equal(go({}), 0); near(go({ sky: [0, 0, 0], sun: [3, 3, 3] }), 1, 1e-6); near(go({ sun: [3, 3, 3] }), 0.3 / (0.6 + 0.3), 0.02);
});
test('one curvature for three colours: the dim underside keeps its colour, the bright top takes the error', () => {
  // blue sky from above, a little warm light from below: up 0.7/0.8/0.95, down 0.10/0.10/0.10, sides without curvature of their own
  const up = [0.7, 0.8, 0.95], down = [0.1, 0.1, 0.1], a = [0.33, 0.4, 0.42], b = Array(9).fill(0), C = [0, 0, 0], t = Array(12).fill(0);
  for (let e = 0; e < 3; e++) { b[e * 3 + 1] = (up[e] - down[e]) / 2; C[e] = ((up[e] + down[e]) / 2 - a[e]) * 1.5; }
  pack(a, b, C, 0, 0.5, t); const q = t.map((v) => Math.floor(v) / 255), U = unpackE(q, [0, 1, 0]), D = unpackE(q, [0, -1, 0]);
  near(D[0] / D[2], 1, 0.12); near(U[0] / U[2], 0.7 / 0.95, 0.08);
});
test('a shipped light file taken apart and written again is the same light; a patch changes only its own ground', () => {
  const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, src = path.join(import.meta.dirname, '../public/data/gi/madison.low.bin'), tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gi-')), 'x.bin');
  const A = unbake(rd(src)), log = console.log; console.log = () => undefined; try { encodeFile({ ...A.h, sections: undefined }, A.r, tmp, () => undefined); } finally { console.log = log; }
  const B = unbake(rd(tmp)); let e = 0, t = 0; A.r.a.forEach((v, i) => { e += Math.abs(v - B.r.a[i]); t += v; }); assert.ok(e / t < 0.02, `off by ${((e / t) * 100).toFixed(1)}%`); assert.deepEqual(A.r.seen, B.r.seen);
  // a part of the block, its light doubled: outside nothing moves, in its middle all does, between them it fades
  const cut = (g: (typeof A.h.grids)[0], v: number) => { const x = v ? 4 : 8, w = v ? 4 : 8; return { ...g, origin: [g.origin[0] + x * g.cell[0], g.origin[1], g.origin[2] + x * g.cell[2]], dims: [w, g.dims[1], w] } as typeof g; }, nh = { ...A.h, grids: A.h.grids.map(cut) };
  const Z = A.h.layers.length * 3, M = (A.h.layers.length + 1) * 2, N = nh.grids.reduce((s, g) => s + probeCount(g), 0), n = { sky: new Float32Array(N * 4).fill(9), a: new Float32Array(N * Z).fill(9), b: new Float32Array(N * Z), c: new Float32Array(N * M), seen: new Uint8Array(N).fill(1), ground: new Uint8Array(64) };
  const O = unbake(rd(src)).r; splice(A.h, O, nh, n, 8); const g = A.h.grids[0], at = (i: number, k: number) => ((k * g.dims[1] + 2) * g.dims[0] + i) * 4;
  assert.equal(O.sky[at(7, 12)], A.r.sky[at(7, 12)]); assert.equal(O.sky[at(12, 12)], 9); if (A.r.seen[at(8, 12) / 4]) assert.ok(O.sky[at(8, 12)] < 9 && O.sky[at(8, 12)] > A.r.sky[at(8, 12)]);
});
test('rebake: a changed front touches the blocks beside it, a changed height those its shadow reaches', () => {
  const B = { a: [0, 100, 0, 100], b: [200, 300, 0, 100] } as Record<string, [number, number, number, number]>, at = (x: number, dh = 0) => [...affected(B, [{ id: 1, box: [x, x + 10, 40, 50], dh }]).keys()];
  assert.deepEqual(at(50), ['a']); assert.deepEqual(at(130), ['a']); assert.deepEqual(at(145), []); assert.deepEqual(at(145, 20), ['a', 'b']); assert.deepEqual(at(50, 100), ['a', 'b']); assert.deepEqual(at(30, -300), ['a']);
});
test('a floodlit board spills onto the wall above it, less with height, and not onto its own back', () => {
  const g = { x: 0, y: 10, z: 0, u: [0, 0, 8] as [number, number, number], v: [0, 4, 0] as [number, number, number], n: [1, 0, 0] as [number, number, number], rgb: [0.6, 0.6, 0.6] as [number, number, number] }, s = spillOf(g);
  assert.ok(Math.abs(Math.hypot(...s.n) - 1) < 1e-9 && Math.abs(s.v.reduce((t, c, e) => t + c * s.n[e], 0)) < 1e-9); near(s.x, 2, 1e-9); near(s.y, 14, 1e-9);
  // on the wall (x = 0, facing +x), from the strip's middle: area x cos x cos / d2
  const E = (y: number) => { const d = [0 - s.x, y - s.y, 0], l = Math.hypot(...d), c = (d[0] * s.n[0] + d[1] * s.n[1]) / l; return c > 0 ? ((-d[0] / l) * c * 8 * 0.6) / (l * l) : 0; };
  assert.ok(E(16) > E(18) && E(18) > E(22) * 2 && E(16) > 0.2 && E(22) < E(16) * 0.15, `${E(16)} ${E(18)} ${E(22)}`); assert.equal(E(9), 0);
});
test('rebake: two maps compared give what is new, gone, redrawn or of another height, and nothing else', () => {
  const h = (key: string, height: number, x = 0) => ({ box: [x, x + 10, 0, 10] as [number, number, number, number], h: height, key }), d = differences(new Map([[1, h('a', 10)], [2, h('b', 10)], [3, h('c', 10)], [4, h('d', 12)]]), new Map([[1, h('a', 10)], [2, h('b2', 10, 5)], [3, h('c', 18)], [5, h('e', 7)]]));
  assert.deepEqual(d.map((c) => [c.id, c.dh]).sort((a, b) => a[0] - b[0]), [[2, 10], [3, 8], [4, -12], [5, 7]]); assert.deepEqual(d.find((c) => c.id === 2)!.box, [0, 15, 0, 10]);
});
test('light list: a white has its temperature, a colour has none; a marquee gives what its area and brightness say', () => {
  near(kelvin([1, 1, 1])!, 6500, 150); assert.ok(kelvin([1, 0.56, 0.21])! < 3600); assert.ok(Math.abs(tubeLumens([1, 0, 0]) - 128) < 1 && Math.abs(tubeLumens([0, 1, 0]) - 689) < 1 && tubeLumens([1, 1, 1]) === 590 && tubeLumens([0.25, 0.45, 1]) > 300, 'red neon gives a fifth of green'); assert.equal(kelvin([1, 0.1, 0.08]), null); assert.equal(kelvin([0.2, 0.4, 1]), null);
  const m = areaLight({ x: 0, y: 4, z: 0, u: [5, 0, 0], v: [0, 0, 2], n: [0, -1, 0], rgb: [3.2, 3.2, 3.2] }, false); assert.equal(m.kind, 'marquee_underside'); near(m.luminance_cd_m2, 208, 1); near(m.lumens, Math.PI * 208 * 40, 200);
});

test('lit signs: a pane of glowing glass is a light once, a bulb is none, a listed one is left out', () => {
  const quad = (x: number, w: number, h: number) => ({ position: [x, 4, 0, x + w, 4, 0, x + w, 4 + h, 0, x, 4 + h, 0], normal: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], uv: [], color: Array(12).fill(0.3), index: [0, 1, 2, 0, 2, 3] }), a = quad(0, 1.4, 1.1), b = quad(3, 0.1, 0.1);
  const two = { position: [...a.position, ...b.position], normal: [...a.normal, ...b.normal], uv: [], color: [...a.color, ...b.color], index: [...a.index, ...b.index.map((i) => i + 4)] }, p = litPanels(two as never);
  assert.equal(p.length, 1); assert.ok(Math.abs(p[0].x - 0.7) < 0.01 && Math.abs(Math.hypot(...p[0].u) - 0.7) < 0.01 && Math.abs(Math.hypot(...p[0].v) - 0.55) < 0.01 && p[0].n[2] === 1);
  assert.ok(listed(p[0], [{ ...p[0], z: 0.2 }])); assert.ok(!listed(p[0], [{ ...p[0], x: 5 }]) && !listed(p[0], [{ ...p[0], n: [0, 0, -1] }]));
});

test("a shop's baked light by its hours: always on is 1, a bar burns, of the ordinary ones some are nearly dark", () => {
  assert.deepEqual(shopNight(0.9, 2), [1, 1, 1]); const Y = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, all = Array.from({ length: 200 }, (_, i) => Y(shopNight(0.7 + i / 400, 0))), bars = Array.from({ length: 200 }, (_, i) => Y(shopNight(0.7 + i / 400, 1)));
  assert.ok(Math.min(...bars) > 0.35 && Math.max(...all) < 1.5); const dark = all.filter((v) => v < 0.3).length / 200; assert.ok(dark > 0.2 && dark < 0.5, `${dark}`);
});
