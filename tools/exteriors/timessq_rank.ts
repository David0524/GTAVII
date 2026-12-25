/** What the sidewalks of Times Square show, as a share of the picture: rays through a real camera (62 degrees high, 16:9, eye 1.65 m), the masses of
 *  docs/exteriors/timessq_massing.json in place of what they replace. Sky and street count as the rest.   npx tsx tools/exteriors/timessq_rank.ts [count] */
import fs from 'node:fs'; import { readChunk } from '../../src/shared/chunkFormat';
const dir = 'public/data/chunks/', M = JSON.parse(fs.readFileSync('docs/exteriors/timessq_massing.json', 'utf8')).buildings as { building: number; name: string; top: number; ring: number[][]; replaces: number[] }[];
const gone = new Set(M.flatMap((m) => m.replaces)), NAME: Record<number, string> = Object.fromEntries(M.map((m) => [m.building, m.name]));
interface Q { id: number; lo: number; hi: number; w: number[] }
const B: Q[] = [];
for (const f of fs.readdirSync(dir).filter((n) => /^-[1-6]_-(7|8|9|10)\.bin$/.test(n))) { const u = fs.readFileSync(dir + f), d = readChunk(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer); for (const b of d.buildings) if (!gone.has(b.id)) B.push({ id: b.id, lo: b.minHeight, hi: b.height, w: Array.from(b.rings[0], (v, i) => v + ((i % 2 ? d.j : d.i) + 0.5) * 200) }); }
for (const m of M) B.push({ id: m.building, lo: 0, hi: m.top, w: m.ring.flat() });
const house = (id: number) => (id >= 4875 && id <= 4889) || (id >= 5687 && id <= 5689) ? 4888 : (id >= 4256 && id <= 4266) || (id >= 5680 && id <= 5682) || id === 5727 ? 4256 : id === 4287 ? 4285 : id === 4153 || id === 4154 ? 4152 : id === 920202 ? 920201 : id;
Object.assign(NAME, { 4888: '1501 Broadway', 920201: "Loew's State building", 920113: 'Astor (closed)', 920114: 'Victoria', 920119: 'Hotel Piccadilly', 4256: '1515 Broadway', 4285: '1500 Broadway', 4152: 'the tower', 1440: 'clothier and Criterion', 1970: '1485-1491 Broadway', 1971: 'Rialto corner (42nd)', 3910: '1472 Broadway', 459: 'Knickerbocker (42nd)' });
const VIEWS: Record<string, [number, number, number, number][]> = { // eye x, z, looking at x, z
  '42nd': [[-598, -1561, -610, -1700], [-622, -1561, -600, -1700], [-566, -1540, -600, -1640]], '43rd': [[-620, -1642, -600, -1800], [-588, -1642, -625, -1760], [-600, -1626, -585, -1575]],
  '45th': [[-622, -1786, -620, -1950], [-592, -1786, -640, -1880], [-600, -1800, -590, -1600]], '47th': [[-630, -1935, -600, -1700], [-596, -1935, -625, -1780], [-620, -1905, -632, -2000]] };
const tot = new Map<number, number[]>(); const keys = Object.keys(VIEWS); let rays = 0;
keys.forEach((k, vi) => { let n = 0; const s = new Map<number, number>();
  for (const [ex, ez, tx, tz] of VIEWS[k]) { const yaw = Math.atan2(tx - ex, tz - ez), pitch = 0.16, H = 54, V = 30; for (let i = 0; i < 160; i++) for (let j = 0; j < 90; j++) { n++; rays++;
    const T = Math.tan((62 * Math.PI) / 360), px = ((i + 0.5) / 160 * 2 - 1) * T * 16 / 9, py = (1 - (j + 0.5) / 90 * 2) * T, cy = Math.sin(pitch) + py * Math.cos(pitch), f = Math.cos(pitch) - py * Math.sin(pitch); void H; void V;
    const dx = Math.sin(yaw) * f - Math.cos(yaw) * px, dz = Math.cos(yaw) * f + Math.sin(yaw) * px; let best = 1e9, id = -1;
    for (const b of B) { const p = b.w; for (let a = 0, c = p.length - 2; a < p.length; c = a, a += 2) { const ax = p[c] - ex, az = p[c + 1] - ez, sx = p[a] - p[c], sz = p[a + 1] - p[c + 1], q = dx * sz - dz * sx; if (Math.abs(q) < 1e-9) continue; const t = (ax * sz - az * sx) / q; if (t < 0.1 || t >= best) continue; const u = (ax * dz - az * dx) / q; if (u < 0 || u > 1) continue; const y = 1.65 + t * cy; if (y >= b.lo && y <= b.hi) { best = t; id = b.id; } } }
    if (id >= 0) s.set(house(id), (s.get(house(id)) ?? 0) + 1); } }
  for (const [id, c] of s) { const r = tot.get(id) ?? keys.map(() => 0); r[vi] = (c / n) * 100; tot.set(id, r); } });
const rows = [...tot].map(([id, r]) => ({ id, r, m: r.reduce((a, b) => a + b, 0) / r.length })).sort((a, b) => b.m - a.m); let cum = 0; const all = rows.reduce((a, q) => a + q.m, 0);
console.log(`| id | house | mean | ${keys.join(' | ')} | of all wall |\n|---|---|---|${keys.map(() => '---').join('|')}|---|`);
for (const q of rows.slice(0, +(process.argv[2] ?? 30))) { cum += q.m; console.log(`| ${q.id} | ${NAME[q.id] ?? ''} | ${q.m.toFixed(1)}% | ${q.r.map((v) => v.toFixed(1)).join(' | ')} | ${((cum / all) * 100).toFixed(0)}% |`); }
