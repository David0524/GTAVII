/** Joins side.py's rows with the city data: front line, height, neighbors. npx tsx tools/exteriors/chelsea/side_faces.ts rows.json > src/world/exteriors/chelsea/side_houses.json   (what is left out goes to stderr) */
import fs from 'node:fs'; import path from 'node:path';
import { readChunk } from '../../../src/shared/chunkFormat'; import { HERO_BUILDINGS } from '../../../src/world/exteriors/buildings';
const { rows } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) as { rows: any[] }, own = new Set(Object.values(HERO_BUILDINGS).filter((b) => !b.id.startsWith('cs')).map((b) => b.gameId)), D = path.resolve('public/data/chunks');
const map = new Map<number, { h: number; p: [number, number][] }>();
for (const f of fs.readdirSync(D)) { const m = /^(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m || +m[1] > -2 || +m[1] < -8 || +m[2] > 2 || +m[2] < -3) continue; const [i, j] = [+m[1], +m[2]], b = fs.readFileSync(path.join(D, f));
  for (const q of readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) { const r = q.rings[0] as unknown as number[], p: [number, number][] = []; for (let k = 0; k < r.length; k += 2) p.push([+(r[k] + (i + 0.5) * 200).toFixed(2), +(r[k + 1] + (j + 0.5) * 200).toFixed(2)]); let A = 0; p.forEach((a, n) => { const c = p[(n + 1) % p.length]; A += a[0] * c[1] - c[0] * a[1]; }); if (A > 0) p.reverse(); map.set(q.id, { h: +q.height.toFixed(1), p }); } }
/** the avenues' middles (x) and the streets' two building lines (z, and which way they look) */
const MID: Record<number, number> = { 6: -398, 7: -602, 8: -877, 9: -1150 }, LINES: [number, number][] = [[120, 1], [142, -1], [43, 1], [63, -1], [-47, 1], [-16, -1], [-125, 1], [-107, -1], [-203, 1], [-185, -1], [-282, 1], [-264, -1], [-361, 1], [-343, -1]];
const seen = new Set<number>(), out: any[] = [], why: Record<string, string[]> = {}; const no = (k: string, r: any) => { (why[k] ??= []).push(`${r.id} ${r.address}`); };
for (const r of rows) {
  if (own.has(r.id)) { no('has a front', r); continue; } if (seen.has(r.id)) { no('two records, one house', r); continue; } const q = map.get(r.id); if (!q) { no('not on the map', r); continue; }
  const per = q.h / r.storeys, st = r.attic || r.raised ? r.storeys + 1 : r.storeys; if (per > 5.3 || q.h / st < 2.35) { no(`height does not fit`, { ...r, address: `${r.address}: ${r.storeys} storeys, map ${q.h} m` }); continue; }
  // odd numbers stand on the north side and look south (+z), even ones look north
  const cx = q.p.reduce((m, a) => m + a[0], 0) / q.p.length, sx = r.ave ? Math.sign(MID[r.ave] - cx) : 0, s = r.no % 2 ? 1 : -1, n = q.p.length, E = q.p.map((a, i) => { const b = q.p[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, L, nz: L ? (b[0] - a[0]) / L : 0, z: (a[1] + b[1]) / 2 }; });
  if (r.ave) { // an avenue house: its front, and at a corner the wall along the street
    const nx = (e: typeof E[0]) => -(e.b[1] - e.a[1]) / e.L, V = E.filter((e) => e.L > 0.25 && nx(e) * sx > 0.94), x0 = V.length ? (sx > 0 ? Math.max : Math.min)(...V.map((e) => e.a[0])) : 0, F = V.filter((e) => Math.abs(e.a[0] - x0) < 2.2), T = E.filter((e) => e.L > 0.8 && Math.abs(e.nz) > 0.94 && LINES.some(([z, d]) => d * e.nz > 0 && Math.abs(e.z - z) < 3.2));
    const G = [...F.map((e) => ({ ...e, side: 0 })), ...T.map((e) => ({ ...e, side: 1 }))].filter((e) => e.L > 0.8); if (!F.length || F.reduce((m, e) => m + e.L, 0) < 3.4) { no('no wall to the avenue', r); continue; }
    seen.add(r.id); const { no: _m, ...rest } = r; void _m; const J: any[] = []; for (const g of G.sort((c, d) => E.findIndex((e) => e.a === c.a) - E.findIndex((e) => e.a === d.a))) { const l = J.find((o) => o.side === g.side && Math.hypot(o.b[0] - g.a[0], o.b[1] - g.a[1]) < 0.02 && Math.abs(g.side ? g.b[1] - o.a[1] : g.b[0] - o.a[0]) < 0.35); if (l) l.b = g.b; else J.push({ a: g.a, b: g.b, side: g.side }); }
    out.push({ ...rest, north: false, h: q.h, f: J.map((e) => [...e.a, ...e.b, e.side]) }); continue; }
  const E1 = E.filter((e) => e.L > 0.25 && e.nz * s > 0.94);
  if (!E1.length) { no('no wall to the street', r); continue; } const z0 = s > 0 ? Math.max(...E1.map((e) => e.z)) : Math.min(...E1.map((e) => e.z)), F = E1.filter((e) => Math.abs(e.z - z0) < 2.2).sort((c, d) => s * (c.a[0] - d.a[0]));
  const X: { a: [number, number]; b: [number, number] }[] = []; for (const e of F) { const l = X[X.length - 1]; if (l && Math.hypot(l.b[0] - e.a[0], l.b[1] - e.a[1]) < 0.02 && Math.abs(l.b[1] - l.a[1]) < 0.35 && Math.abs(e.b[1] - l.a[1]) < 0.35) l.b = e.b; else X.push({ a: e.a, b: e.b }); }
  const W = X.reduce((m, e) => m + Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), 0); if (W < 3.4) { no('front too narrow', r); continue; }
  seen.add(r.id); const { no: _n, ...rest } = r; void _n; out.push({ ...rest, north: s > 0, h: q.h, f: X.filter((e) => Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) > 0.8).map((e) => [...e.a, ...e.b]) });
}
out.sort((a, b) => (a.ave ?? 0) - (b.ave ?? 0) || a.street - b.street || +a.north - +b.north || b.f[0][0] - a.f[0][0]);
process.stdout.write('[\n' + out.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n'); for (const [k, v] of Object.entries(why)) process.stderr.write(`${k} (${v.length}): ${v.slice(0, k.startsWith('height') ? 60 : 8).join('; ')}\n`);
