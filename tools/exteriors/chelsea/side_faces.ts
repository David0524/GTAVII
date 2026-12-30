/** Joins side.py's rows with the city data: front line, height, neighbors. npx tsx tools/exteriors/chelsea/side_faces.ts rows.json > src/world/exteriors/chelsea/side_houses.json   (what is left out goes to stderr) */
import fs from 'node:fs'; import path from 'node:path';
import { readChunk } from '../../../src/shared/chunkFormat'; import { HERO_BUILDINGS } from '../../../src/world/exteriors/buildings';
const { rows } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) as { rows: any[] }, own = new Set(Object.values(HERO_BUILDINGS).filter((b) => !b.id.startsWith('cs')).map((b) => b.gameId)), D = path.resolve('public/data/chunks');
const map = new Map<number, { h: number; p: [number, number][] }>();
for (const f of fs.readdirSync(D)) { const m = /^(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m || +m[1] > -2 || +m[1] < -8 || +m[2] > 2 || +m[2] < -3) continue; const [i, j] = [+m[1], +m[2]], b = fs.readFileSync(path.join(D, f));
  for (const q of readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) { const r = q.rings[0] as unknown as number[], p: [number, number][] = []; for (let k = 0; k < r.length; k += 2) p.push([+(r[k] + (i + 0.5) * 200).toFixed(2), +(r[k + 1] + (j + 0.5) * 200).toFixed(2)]); let A = 0; p.forEach((a, n) => { const c = p[(n + 1) % p.length]; A += a[0] * c[1] - c[0] * a[1]; }); if (A > 0) p.reverse(); map.set(q.id, { h: +q.height.toFixed(1), p }); } }
const seen = new Set<number>(), out: any[] = [], why: Record<string, string[]> = {}; const no = (k: string, r: any) => { (why[k] ??= []).push(`${r.id} ${r.address}`); };
for (const r of rows) {
  if (own.has(r.id)) { no('has a front', r); continue; } if (seen.has(r.id)) { no('two records, one house', r); continue; } const q = map.get(r.id); if (!q) { no('not on the map', r); continue; }
  const per = q.h / r.storeys, st = r.attic || r.raised ? r.storeys + 1 : r.storeys; if (per > 5.3 || q.h / st < 2.35) { no(`height does not fit`, { ...r, address: `${r.address}: ${r.storeys} storeys, map ${q.h} m` }); continue; }
  // odd numbers stand on the north side and look south (+z), even ones look north
  const s = r.no % 2 ? 1 : -1, n = q.p.length, E = q.p.map((a, i) => { const b = q.p[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, L, nz: L ? (b[0] - a[0]) / L : 0, z: (a[1] + b[1]) / 2 }; }).filter((e) => e.L > 0.25 && e.nz * s > 0.94);
  if (!E.length) { no('no wall to the street', r); continue; } const z0 = s > 0 ? Math.max(...E.map((e) => e.z)) : Math.min(...E.map((e) => e.z)), F = E.filter((e) => Math.abs(e.z - z0) < 2.2).sort((c, d) => s * (c.a[0] - d.a[0]));
  const X: { a: [number, number]; b: [number, number] }[] = []; for (const e of F) { const l = X[X.length - 1]; if (l && Math.hypot(l.b[0] - e.a[0], l.b[1] - e.a[1]) < 0.02 && Math.abs(l.b[1] - l.a[1]) < 0.35 && Math.abs(e.b[1] - l.a[1]) < 0.35) l.b = e.b; else X.push({ a: e.a, b: e.b }); }
  const W = X.reduce((m, e) => m + Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), 0); if (W < 3.4) { no('front too narrow', r); continue; }
  seen.add(r.id); const { no: _n, ...rest } = r; void _n; out.push({ ...rest, north: s > 0, h: q.h, f: X.filter((e) => Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) > 0.8).map((e) => [...e.a, ...e.b]) });
}
out.sort((a, b) => a.street - b.street || +a.north - +b.north || b.f[0][0] - a.f[0][0]);
process.stdout.write('[\n' + out.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n'); for (const [k, v] of Object.entries(why)) process.stderr.write(`${k} (${v.length}): ${v.slice(0, k.startsWith('height') ? 60 : 8).join('; ')}\n`);
