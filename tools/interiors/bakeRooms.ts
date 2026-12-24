/**
 * Traces the light of a story room and writes public/data/interiors/light/<unit id>.bin.gz (format and loading: src/interiors/roomLight.ts).
 *   node --import tsx tools/interiors/bakeRooms.ts <unit id> [--texel 0.05] [--rays 256] [--draft] [--threads 4] [--only lobby,floor11]
 * Lamps, windows and the street door light the room directly with soft shadows; three bounces carry the color of floor and walls on. Run it
 * again after any change to the room's geometry, colors or lamps: a file made for other geometry is ignored by the game.
 */
import { Worker } from 'node:worker_threads';
import { gzipSync } from 'node:zlib'; import fs from 'node:fs'; import path from 'node:path';
import { decodeIndex } from '../../src/interiors/indexFormat'; import { buildInterior } from '../../src/interiors/build'; import { readChunk } from '../../src/shared/chunkFormat';
import { packCharts, litMeshes, lightHash, encodeRgbm, balanced, type RoomLightHead } from '../../src/interiors/roomLight';
import type { MeshArrays } from '../../src/interiors/spec';
import { buildBvh, type Lamp, type Pane, type Scene } from './trace';

const ROOT = path.resolve(import.meta.dirname, '../..'), A = process.argv.slice(2), opt = (k: string, d: number) => { const i = A.indexOf(`--${k}`); return i >= 0 ? +A[i + 1] : d; }, id = A[0], draft = A.includes('--draft'), t0 = Date.now(), say = (...a: unknown[]) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s`, ...a);
const F32 = (n: number) => new Float32Array(new SharedArrayBuffer(n * 4)), I32 = (n: number) => new Int32Array(new SharedArrayBuffer(n * 4));
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')), () => undefined);
const b = idx.buildings.find((q) => q.units.some((u) => u.id === id)); if (!b) throw new Error(`no unit ${id}`); const u = b.units.find((q) => q.id === id)!;
const q0 = fs.readFileSync(path.join(ROOT, `public/data/chunks/${b.i}_${b.j}.bin`)), rec = readChunk(q0.buffer.slice(q0.byteOffset, q0.byteOffset + q0.byteLength) as ArrayBuffer).buildings.find((q) => q.id === b.id), ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
const B = buildInterior({ unit: u, building: b as never, quality: 'high', ring, street: '', noBake: true, charts: true }), hash = lightHash(B), texel = opt('texel', 0.05), at = packCharts(B.cells, texel);
if (!at) throw new Error('the charts do not fit one layer'); say(id, `atlas ${at.W} x ${at.H}, texel ${at.texel.toFixed(3)} m, ${at.charts.length} charts, hash ${hash}`);

// --- sites: every texel of every chart, then every vertex that has no texel, then door leaves, then probes
const S: number[] = [], base: number[] = []; const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => { S.push(x, y, z, nx, ny, nz); return S.length / 6 - 1; };
const chartOf = B.cells.map((c) => new Int32Array(c.opaque.position.length / 3).fill(-1));
at.charts.forEach((q, i) => { const ch = B.cells[q.cell].opaque.charts!, k = q.k; base[i] = S.length / 6; for (let n = 0; n < (ch[k + 13] + 1) * (ch[k + 14] + 1); n++) chartOf[q.cell][ch[k + 12] + n] = i;
  for (let j = 0; j < q.th; j++) for (let s = 0; s < q.tw; s++) { const f = Math.min(1 - 1e-3, Math.max(1e-3, s / (q.tw - 1))), t = Math.min(1 - 1e-3, Math.max(1e-3, j / (q.th - 1))); put(ch[k] + ch[k + 3] * f + ch[k + 6] * t, ch[k + 1] + ch[k + 4] * f + ch[k + 7] * t, ch[k + 2] + ch[k + 5] * f + ch[k + 8] * t, ch[k + 9], ch[k + 10], ch[k + 11]); } });
const texels = S.length / 6, siteCell: number[] = []; at.charts.forEach((q) => { for (let k = 0; k < q.tw * q.th; k++) siteCell.push(q.cell); }); const meshes = litMeshes(B), vsite = meshes.map((m) => new Int32Array(m.position.length / 3));
const doorOf = new Map(B.doors.map((d) => [d.mesh, d])), cellOf = new Map(B.cells.map((c, i) => [c.opaque, i]));
const pose = (m: MeshArrays, v: number): number[] => { const p = m.position, n = m.normal, d = doorOf.get(m); if (!d) return [p[3 * v], p[3 * v + 1], p[3 * v + 2], n[3 * v], n[3 * v + 1], n[3 * v + 2]]; const c = Math.cos(d.yaw), s = Math.sin(d.yaw); return [d.hinge[0] + p[3 * v] * c + p[3 * v + 2] * s, d.hinge[1] + p[3 * v + 1], d.hinge[2] - p[3 * v] * s + p[3 * v + 2] * c, n[3 * v] * c + n[3 * v + 2] * s, n[3 * v + 1], -n[3 * v] * s + n[3 * v + 2] * c]; };
meshes.forEach((m, k) => { const ci = cellOf.get(m), ch = ci === undefined ? null : chartOf[ci]; for (let v = 0; v < vsite[k].length; v++) { if (ch && ch[v] >= 0) { vsite[k][v] = -1; continue; } const [x, y, z, nx, ny, nz] = pose(m, v); vsite[k][v] = put(x, y, z, nx, ny, nz); const d = doorOf.get(m); siteCell.push(d ? d.cellA : ci ?? B.cells.findIndex((c) => c.glass === m)); } });
const vols: RoomLightHead['vols'] = [], volBase: number[] = [];
B.cells.forEach((c, i) => { if (c.variant || c.outdoor) return; const bx = c.box, e = [bx[3] - bx[0], bx[4] - bx[1], bx[5] - bx[2]], step = 0.5, dims = e.map((v) => Math.max(2, Math.ceil(v / step) + 1)) as [number, number, number]; volBase.push(S.length / 6); vols.push({ cell: i, origin: [bx[0], bx[1], bx[2]], step, dims });
  const p = (n: number, a: number) => Math.min(bx[a + 3] - 0.08, Math.max(bx[a] + 0.08, bx[a] + n * step)); for (let z = 0; z < dims[2]; z++) for (let y = 0; y < dims[1]; y++) for (let x = 0; x < dims[0]; x++) { put(p(x, 0), p(y, 1), p(z, 2), 0, 0, 0); siteCell.push(i); } });
const cards0 = S.length / 6; for (const a of B.art) { put(a.x + (a.ny ? 0 : a.nx * 0.012), a.y + (a.ny ? 0.012 : 0), a.z + (a.ny ? 0 : a.nz * 0.012), a.ny ? 0 : a.nx, a.ny ? 1 : 0, a.ny ? 0 : a.nz); siteCell.push(B.cells.findIndex((c) => !c.variant && !c.outdoor && a.x >= c.box[0] - 0.1 && a.x <= c.box[3] + 0.1 && a.y >= c.box[1] - 0.1 && a.y <= c.box[4] + 0.1 && a.z >= c.box[2] - 0.1 && a.z <= c.box[5] + 0.1)); }
const N = S.length / 6, sites = F32(N * 6); sites.set(S);
/** --only a,b: work in progress, the other cells stay dark. Bounce light is smooth: big charts trace every second texel and fill in between */
const oi = A.indexOf('--only'), only = oi >= 0 ? A[oi + 1].split(',') : null, on = B.cells.map((c) => { const n = c.variant ? B.cells.find((q) => q.id === c.variant!.of)!.name : c.name; return !only || only.some((q) => n.includes(q)); });
const listOf = (skip: (i: number) => boolean) => { const l: number[] = []; for (let i = 0; i < N; i++) if (on[siteCell[i]] && !skip(i)) l.push(i); const a = I32(l.length); a.set(l); return a; };
const half = new Uint8Array(N); at.charts.forEach((q, c) => { if (q.tw < 7 || q.th < 7) return; for (let y = 0; y < q.th; y++) for (let x = 0; x < q.tw; x++) if ((x & 1 && x < q.tw - 1) || (y & 1 && y < q.th - 1)) half[base[c] + y * q.tw + x] = 1; });
const allSites = listOf(() => false), coarse = listOf((i) => !!half[i]);
/** the skipped texels, from the traced ones on either side */
const fillHalf = (L: Float32Array, n: number) => at.charts.forEach((q, c) => { if (q.tw < 7 || q.th < 7) return; const o = base[c], lo = (v: number, m: number) => (v === m - 1 ? v : v & ~1), hi = (v: number, m: number) => Math.min(m - 1, (v & ~1) + 2);
  for (let y = 0; y < q.th; y++) for (let x = 0; x < q.tw; x++) { const k = o + y * q.tw + x; if (!half[k]) continue; const x0 = lo(x, q.tw), x1 = x === x0 ? x : hi(x, q.tw), y0 = lo(y, q.th), y1 = y === y0 ? y : hi(y, q.th); for (let a = 0; a < n; a++) L[k * n + a] = (L[(o + y0 * q.tw + x0) * n + a] + L[(o + y0 * q.tw + x1) * n + a] + L[(o + y1 * q.tw + x0) * n + a] + L[(o + y1 * q.tw + x1) * n + a]) / 4; } });

// --- what blocks and reflects: opaque meshes of real cells and closed doors; no glass, no scene-only decor, no glowing bulbs
const P: number[] = [], T: number[] = [], alb: number[] = [], site: number[] = [], uvs: number[] = [];
meshes.forEach((m, k) => { const ci = cellOf.get(m), d = doorOf.get(m); if (!d && (ci === undefined || B.cells[ci].variant || B.cells[ci].outdoor)) return; const o = P.length / 3; for (let v = 0; v < m.position.length / 3; v++) { const q = pose(m, v); P.push(q[0], q[1], q[2]); }
  for (let t = 0; t < m.index.length; t += 3) { const vs = [m.index[t], m.index[t + 1], m.index[t + 2]], pat = Math.round(m.pat[4 * vs[0]]); if (pat < 0 || pat === 16) continue; T.push(o + vs[0], o + vs[1], o + vs[2]);
    for (let a = 0; a < 3; a++) alb.push(Math.min(0.82, 0.88 * (m.color[3 * vs[0] + a] + m.color[3 * vs[1] + a] + m.color[3 * vs[2] + a]) / 3));
    const c = ci === undefined ? -1 : chartOf[ci][vs[0]]; if (c >= 0) { const q = at.charts[c], uv = m.uv2!; site.push(base[c], -1 - q.tw, 0); for (const v of vs) uvs.push(uv[2 * v] * 2048 - 0.5 - q.x, uv[2 * v + 1] * 1024 - 0.5 - q.y); } else { site.push(vsite[k][vs[0]], vsite[k][vs[1]], vsite[k][vs[2]]); uvs.push(0, 0, 0, 0, 0, 0); } } });
const pos = F32(P.length); pos.set(P); const tri = new Uint32Array(new SharedArrayBuffer(T.length * 4)); tri.set(T); const albA = F32(alb.length); albA.set(alb); const siteA = I32(site.length); siteA.set(site); const uvA = F32(uvs.length); uvA.set(uvs);
const bvh = buildBvh(pos, tri);
const lamps: Lamp[] = B.lights.filter((l) => l.intensity > 0 && l.kind !== 'window').map((l) => { const c = balanced(l.color); return { x: l.x, y: l.y, z: l.z, r: c[0] * l.intensity, g: c[1] * l.intensity, b: c[2] * l.intensity, kind: l.shade ? 3 : l.kind === 'shade' ? 1 : l.kind === 'bulb' ? 0 : 2, hx: l.kind === 'tube' ? 0.55 : 0, hz: 0, rad: l.kind === 'bulb' ? 0.07 : 0.04, screen: !!l.screen }; });
const panes: Pane[] = B.portals.filter((p) => p.b === -1).map((p) => { const [a, q, , d] = p.pts, ex = [q[0] - a[0], q[1] - a[1], q[2] - a[2]], ey = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]], l = Math.hypot(...n) || 1; return { a: [...a], ex, ey, n: n.map((v) => v / l), area: l, k: B.cells[p.a].win ?? 1 }; });
const scene: Scene = { pos, tri, alb: albA, site: siteA, uvs: uvA, nodes: bvh.nodes, meta: bvh.meta, order: bvh.order, lamps, panes };
say(`${N} samples (${texels} texels), ${tri.length / 3} triangles, ${lamps.length} lamps, ${panes.length} panes`);
if (A.includes('--panes')) for (const p of panes) console.log(p.a.map((v) => v.toFixed(2)).join(','), 'ex', p.ex.map((v) => v.toFixed(2)).join(','), 'ey', p.ey.map((v) => v.toFixed(2)).join(','));

// --- passes
const W = Array.from({ length: opt('threads', 4) }, () => new Worker(new URL('./traceWorker.ts', import.meta.url), { workerData: { S: scene, sites }, execArgv: ['--import', 'tsx'] }));
const pass = async (m: { mode: 'direct' | 'bounce'; rays: number; list: Int32Array; prev: Float32Array; out: Float32Array; seed: number; bad?: Float32Array; dir?: Float32Array }) => { const next = I32(1); await Promise.all(W.map((w) => new Promise<void>((r, j) => { w.once('message', () => r()); w.once('error', j); w.postMessage({ ...m, next }); }))); };
const direct = F32(N * 4), tot = F32(N * 4), bou = F32(N * 4), bad = F32(N), dir = F32(N * 6), rays = draft ? 64 : opt('rays', 256);
await pass({ mode: 'direct', rays: 0, list: allSites, prev: tot, out: direct, seed: 1, dir }); say('direct');
/** texels inside furniture or under a rug take their light from the nearest good neighbors; smooth = noise filter that keeps shadow edges */
const mend = (L: Float32Array) => at.charts.forEach((q, i) => { const o = base[i], n = q.tw * q.th, ok = new Uint8Array(n); let good = 0; for (let k = 0; k < n; k++) if (bad[o + k] < 0.12) { ok[k] = 1; good++; } if (!good || good === n) return;
  for (let it = 0; it < 24 && good < n; it++) { const add: [number, number[]][] = []; for (let y = 0; y < q.th; y++) for (let x = 0; x < q.tw; x++) { const k = y * q.tw + x; if (ok[k]) continue; const s = [0, 0, 0, 0]; let c = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= q.tw || yy >= q.th || !ok[yy * q.tw + xx]) continue; for (let a = 0; a < 4; a++) s[a] += L[(o + yy * q.tw + xx) * 4 + a]; c++; } if (c) add.push([k, s.map((v) => v / c)]); } for (const [k, v] of add) { L.set(v, (o + k) * 4); ok[k] = 1; good++; } } });
const smooth = (L: Float32Array, R: number, edge: number) => at.charts.forEach((q, i) => { const o = base[i], n = q.tw * q.th; if (n < 16) return; const src = L.slice(o * 4, (o + n) * 4);
  for (let y = 0; y < q.th; y++) for (let x = 0; x < q.tw; x++) { const k = (y * q.tw + x) * 4, l0 = src[k] + src[k + 1] + src[k + 3]; let w = 0; const s = [0, 0, 0, 0]; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= q.tw || yy >= q.th) continue; const j = (yy * q.tw + xx) * 4, d = (src[j] + src[j + 1] + src[j + 3] - l0) / (edge * (l0 + 0.02)), g = Math.exp(-(dx * dx + dy * dy) / (R * R) - d * d); w += g; for (let a = 0; a < 4; a++) s[a] += src[j + a] * g; } for (let a = 0; a < 4; a++) L[o * 4 + k + a] = s[a] / w; } });
tot.set(direct);
for (let k = 0; k < 3; k++) { await pass({ mode: 'bounce', rays: k === 2 ? rays : Math.min(64, rays), list: coarse, prev: tot, out: bou, seed: 100 + k, bad }); fillHalf(bou, 4); fillHalf(bad, 1); if (k === 0) mend(direct); mend(bou); smooth(bou, k === 2 ? 2 : 1, 0.6); for (let i = 0; i < tot.length; i++) tot[i] = direct[i] + bou[i]; say(`bounce ${k + 1}`); }
for (const w of W) void w.terminate(); { const d = direct.slice(); smooth(d, 1, 0.35); for (let i = 0; i < tot.length; i++) tot[i] = d[i] + bou[i]; }

// --- write
const TT = at.W * at.H, nv = meshes.reduce((s, m) => s + m.light.length / 4, 0), np = vols.reduce((s, v) => s + v.dims[0] * v.dims[1] * v.dims[2], 0), body = new Uint8Array(TT * 8 + (nv + np) * 5 + np * 6), five = new Uint8Array(5);
at.charts.forEach((q, i) => { const ch = B.cells[q.cell].opaque.charts!, un = (o: number) => { const l = Math.hypot(ch[q.k + o], ch[q.k + o + 1], ch[q.k + o + 2]); return [ch[q.k + o] / l, ch[q.k + o + 1] / l, ch[q.k + o + 2] / l]; }, U = un(3), V = un(6); for (let y = -1; y <= q.th; y++) for (let x = -1; x <= q.tw; x++) { const k = (base[i] + Math.min(q.th - 1, Math.max(0, y)) * q.tw + Math.min(q.tw - 1, Math.max(0, x))) * 4, o = (q.y + y) * at.W + q.x + x; encodeRgbm(tot[k], tot[k + 1], tot[k + 2], tot[k + 3], five, 0); body.set(five.subarray(0, 4), o * 4); const s = k / 4 * 6, f = 1 / (0.3 * tot[k] + 0.59 * tot[k + 1] + 0.11 * tot[k + 2] + tot[k + 3] + 1e-4), e = (A: number[]) => Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, f * ((dir[s] + dir[s + 3]) * A[0] + (dir[s + 1] + dir[s + 4]) * A[1] + (dir[s + 2] + dir[s + 5]) * A[2])))); body[TT * 4 + o * 4] = five[4]; body[TT * 4 + o * 4 + 1] = e(U); body[TT * 4 + o * 4 + 2] = e(V); body[TT * 4 + o * 4 + 3] = 255; } });
let o = TT * 8; meshes.forEach((_m, k) => { for (let v = 0; v < vsite[k].length; v++, o += 5) { const s = vsite[k][v] * 4; if (s >= 0) encodeRgbm(tot[s], tot[s + 1], tot[s + 2], tot[s + 3], body, o); } });
vols.forEach((v, i) => { for (let k = 0; k < v.dims[0] * v.dims[1] * v.dims[2]; k++, o += 5) { const s = (volBase[i] + k) * 4; encodeRgbm(tot[s], tot[s + 1], tot[s + 2], tot[s + 3], body, o); } });
// where the light comes from at each probe, as a share of all that reaches it
vols.forEach((v, i) => { for (let k = 0; k < v.dims[0] * v.dims[1] * v.dims[2]; k++, o += 6) { const s = volBase[i] + k, L = 0.3 * tot[4 * s] + 0.59 * tot[4 * s + 1] + 0.11 * tot[4 * s + 2] + 1e-5, W = tot[4 * s + 3] + 1e-5; for (let a = 0; a < 6; a++) body[o + a] = Math.round(127 * Math.max(-1, Math.min(1, dir[6 * s + a] / (a < 3 ? L : W)))) & 255; } });
let head = JSON.stringify({ id, hash, w: at.W, h: at.H, texel: +at.texel.toFixed(4), cards: B.art.map((_a, i) => { const k = (cards0 + i) * 4; return [+((0.3 * tot[k] + 0.59 * tot[k + 1] + 0.11 * tot[k + 2]) / 0.74).toFixed(3), +tot[k + 3].toFixed(3)]; }), vols } satisfies RoomLightHead); head += ' '.repeat((4 - (Buffer.byteLength(head) % 4)) % 4);
const hb = Buffer.from(head), len = Buffer.alloc(4); len.writeUInt32LE(hb.length); const outDir = path.join(ROOT, 'public/data/interiors/light'); fs.mkdirSync(outDir, { recursive: true }); const gz = gzipSync(Buffer.concat([len, hb, body]), { level: 9 }); fs.writeFileSync(path.join(outDir, `${id}.bin.gz`), gz);
const lf = path.join(ROOT, 'src/interiors/roomLight.json'), list = JSON.parse(fs.readFileSync(lf, 'utf8')); list[id] = { texel, hash }; fs.writeFileSync(lf, JSON.stringify(Object.fromEntries(Object.entries(list).sort()), null, 1) + '\n');
say(`wrote ${(gz.length / 1048576).toFixed(1)} MB (${(body.length / 1048576).toFixed(1)} unpacked)`);
