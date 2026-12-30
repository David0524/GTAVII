/** Street fronts for the row kit, from the game's own data: npx tsx tools/exteriors/rowdata.ts -> src/world/exteriors/rowFronts.ts
 *  Another area: rowdata.ts <id,id…> <out.ts> <EXPORT_NAME>
 *  Faces are the footprint edges with sidewalk outside and a road beyond (n = (-tz, tx) out); doors and shop kinds are the
 *  interiors index's street units; order is by how much of each building a player on the block sees. */
import fs from 'node:fs'; import { readChunk } from '../../src/shared/chunkFormat'; import { SHOP_KIND_ID } from '../../src/interiors/windowRooms';
const HERO = new Set([3742, 436, 4914, 4915, 4916, 4917, 4354, 669]);
/** visibility order: scratch ranking of 2026-12-23 (sidewalk and park eye points on the block, 2D rays, height and distance weighted) */
const [idsA, outA, nameA] = process.argv.slice(2);
const ORDER = idsA ? idsA.split(',').map(Number) : [2814, 2815, 1462, 2833, 1865, 2105, 1172, 490, 2560, 3782, 357, 4000, 2790, 1830, 3665, 1395, 4355, 3554, 1350, 1197, 3242, 3715, 3651, 1923, 3367, 3272, 3409, 3751, 3714, 2442, 3587, 3001, 358, 359,
  // the streets behind, by tools/exteriors/rowrank.ts (Met Life's block and 41 Madison are landmarks, not row fronts)
  3983, 3109, 744, 793, 3458, 2450, 3549, 3245, 1776, 1736, 2395, 3905, 2034, 1659, 3468, 3304, 1260, 3990, 2789, 3410, 36, 3687, 1359, 2356, 2870,
  // the player's first walk (docs/research OPENING_WALK): 224 Fifth, 21 W 26th, 1145 to 1153 and 929 to 933 Broadway
  617, 1577, 2049, 3601, 3760, 2240, 901, 2993, 1494, 245,
  // and the plain ones between them: 204 to 208, 222, 226 Fifth, 922 to 930 and 1129 to 1143 Broadway, the W 26th corner
  354, 693, 3427, 3708, 3657, 1346, 3217, 1959, 3299, 1109, 926, 2852, 3603, 1458, 3307,
  // W 23rd on to Sixth
  3675, 1408, 2951, 1287, 987, 3330, 1722, 263];
const hit = (p: ArrayLike<number>, x: number, z: number) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const dir = 'public/data/chunks/', D = fs.readdirSync(dir).filter((f) => (idsA ? /^-?\d+_-?\d+\.bin$/ : /^-?[0-3]_-?[0-3]\.bin$/).test(f)).map((f) => { const u = fs.readFileSync(dir + f); return readChunk(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer); });
const W = (d: { i: number; j: number }, r: ArrayLike<number>) => Array.from(r, (v, i) => +(v + ((i % 2 ? d.j : d.i) + 0.5) * 200).toFixed(2));
const B = D.flatMap((d) => d.buildings.filter((b) => b.height >= 0.5).map((b) => ({ ...b, w: W(d, b.rings[0]) }))), G = D.flatMap((d) => d.ground.map((g) => ({ k: g.kind as number, w: W(d, g.rings[0]) })));
const built = (x: number, z: number) => B.some((b) => b.minHeight < 3 && hit(b.w, x, z)), kinds = (x: number, z: number) => G.filter((g) => hit(g.w, x, z)).map((g) => g.k);
const idx = JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as { kinds: string[]; b: any[][] };
const rows: string[] = [];
for (const id of ORDER) {
  if (HERO.has(id)) continue; const b = B.find((q) => q.id === id && q.minHeight < 3); if (!b) { console.log('missing', id); continue; }
  const ix = idx.b.find((q) => q[0] === id), pts: [number, number][] = []; for (let i = 0; i < b.w.length; i += 2) pts.push([b.w[i], b.w[i + 1]]);
  let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) pts.reverse(); // so that n = (-tz, tx) …
  const mid = (p: number[], q: number[], o: number): [number, number] => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L]; return [(p[0] + q[0]) / 2 + n[0] * o, (p[1] + q[1]) / 2 + n[1] * o]; };
  const inside = (() => { const m = mid(pts[0], pts[1], 0.3); return hit(b.w, m[0], m[1]); })(); if (inside) pts.reverse(); // … points out
  const raw: { a: [number, number]; b: [number, number] }[] = [], lots: number[][] = [];
  // the roof a wall meets at a point just outside it (0: open ground)
  const roofAt = (x: number, z: number) => Math.max(0, ...B.filter((q) => q !== b && hit(q.w, x, z)).map((q) => q.height));
  const lotRuns = (p: [number, number], q: [number, number], L: number) => {
    const N = Math.max(1, Math.round(L)), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; let s0 = 0, h0 = -1;
    const put = (s1: number) => { if (h0 >= 0 && b.height - h0 > 1 && s1 - s0 > 0.2) lots.push([p[0] + t[0] * s0, p[1] + t[1] * s0, p[0] + t[0] * s1, p[1] + t[1] * s1, h0].map((v) => +v.toFixed(2))); };
    for (let k = 0; k < N; k++) { const s = ((k + 0.5) * L) / N, h = roofAt(p[0] + t[0] * s - t[1] * 0.6, p[1] + t[1] * s + t[0] * 0.6); if (h0 >= 0 && Math.abs(h - h0) > 1) { put((k * L) / N); s0 = (k * L) / N; h0 = h; } else h0 = h0 < 0 ? h : Math.min(h0, h); }
    put(L);
  };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.4) continue;
    const m1 = mid(p, q, 1.2); if (built(m1[0], m1[1])) { lotRuns(p, q, L); continue; } const road = [4, 6, 8, 10, 12].some((o) => { const m = mid(p, q, o); return !built(m[0], m[1]) && kinds(m[0], m[1]).includes(0); }) && [2, 4].every((o) => { const m = mid(p, q, o); return !built(m[0], m[1]); });
    if (!road || !kinds(m1[0], m1[1]).length) { lotRuns(p, q, L); continue; }
    const last = raw[raw.length - 1], t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
    if (last && Math.hypot(last.b[0] - p[0], last.b[1] - p[1]) < 0.5) { const l2 = Math.hypot(last.b[0] - last.a[0], last.b[1] - last.a[1]); if (((last.b[0] - last.a[0]) * t[0] + (last.b[1] - last.a[1]) * t[1]) / l2 > 0.99) { last.b = q; continue; } }
    raw.push({ a: p, b: q });
  }
  const faces = raw.filter((f) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) > 3).map((f) => {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], doors: number[][] = [];
    for (const u of (ix?.[14] ?? []) as number[][]) { const x = u[1] + Math.cos(u[3]) * u[6], z = u[2] + Math.sin(u[3]) * u[6], s = (x - f.a[0]) * t[0] + (z - f.a[1]) * t[1], off = Math.abs((x - f.a[0]) * -t[1] + (z - f.a[1]) * t[0]); if (off < 0.8 && s > 0 && s < L) doors.push([+s.toFixed(2), u[7], SHOP_KIND_ID[idx.kinds[u[0]]] ?? 0]); }
    return [...f.a, ...f.b, doors] as const;
  });
  // front edges too short to be a face (chamfers, jogs): closed in the front's own wall
  const near = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.02;
  const fills = raw.filter((f) => Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) <= 3).map((f) => [...f.a, ...f.b]);
  for (const f of faces) for (const g of faces) { const p = [f[2], f[3]], q = [g[0], g[1]], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (f !== g && d > 0.02 && d < 0.6 && !fills.some((x) => near(x, p) || near(x.slice(2), q))) fills.push([...p, ...q] as number[]); }
  const num = String(ix?.[12] ?? ''); rows.push(`  { id: ${id}, address: ${JSON.stringify(num)}, year: ${b.year || 1900}, h: ${+b.height.toFixed(1)}, style: ${b.style}, faces: ${JSON.stringify(faces)}, lots: ${JSON.stringify(lots)}, fills: ${JSON.stringify(fills)} },`);
  console.log(id, num, b.year, 'h', b.height, faces.map((f) => Math.hypot(f[2] - f[0], f[3] - f[1]).toFixed(1) + 'm ' + f[4].length + 'd').join(' | '));
}
if (idsA) fs.writeFileSync(outA, `/** Generated by tools/exteriors/rowdata.ts (faces as in rowFronts.ts). */\nimport type { RowFront } from '${/exteriors\/[^/]+\//.test(outA ?? '') ? '../rowFronts' : './rowFronts'}';\nexport const ${nameA}: RowFront[] = [\n${rows.join('\n')}\n];\n`);
else fs.writeFileSync('src/world/exteriors/rowFronts.ts', `/** Generated by tools/exteriors/rowdata.ts: the block's ordinary buildings, most seen first. faces: [ax, az, bx, bz, doors [s, width,\n *  SHOP_KIND_ID][]] with the outward normal (-tz, tx); lots: the bare walls over the neighbours' roofs [ax, az, bx, bz, from]; fills: front edges too short for a face. */\nexport interface RowFront { id: number; address: string; year: number; h: number; style: number; faces: [number, number, number, number, number[][]][]; lots: number[][]; fills: number[][] }\nexport const ROW_FRONTS: RowFront[] = [\n${rows.join('\n')}\n];\n`);
