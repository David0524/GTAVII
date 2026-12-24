/**
 * All suspect ground in the playable area (and its 80 m rim): what the game invented, what the records say stood there, and how much
 * of it a player sees. Writes docs/research/buildings/SUSPECTS.csv and .md.   npx tsx tools/research/suspects.ts
 * Visibility = share of all wall seen (solid angle, nearer buildings hiding farther ones) from eye points every 16 m on every street and
 * park inside the playable edge; avenues count double, as most play and driving is there.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { PERIOD_OVERRIDES } from '../pipeline/era1974.ts';
import { ROOT } from '../pipeline/common.ts';
import { CHUNK_SIZE } from '../../src/shared/geo.ts';
import { readChunk } from '../../src/shared/chunkFormat.ts';
import { PLAYABLE, inPlayable, edgeDistance } from '../../src/shared/bounds.ts';
import { CACHE, area, box, centroid, city, gameBuildings, overlap, stood1974, type CityBuilding, type GameBuilding, type P } from './lib.ts';

const c = await city(), game = gameBuildings(), RIM = -80;
const built: Record<string, string> = fs.existsSync(path.join(CACHE, 'fronts_built.json')) ? JSON.parse(fs.readFileSync(path.join(CACHE, 'fronts_built.json'), 'utf8')) : {};
const inside = (r: P[], x: number, z: number) => { let v = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) v = !v; return v; };

// ---- ground and eye points
const ground: { kind: number; r: P[] }[] = [], dir = path.join(ROOT, 'public/data/chunks');
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.bin'))) {
  const b = fs.readFileSync(path.join(dir, f)), k = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), ox = (k.i + 0.5) * CHUNK_SIZE, oz = (k.j + 0.5) * CHUNK_SIZE;
  for (const g of k.ground) { const r = g.rings[0], o: P[] = []; for (let q = 0; q < r.length; q += 2) o.push([r[q] + ox, r[q + 1] + oz]); ground.push({ kind: g.kind, r: o }); }
}
const streets: { n: string; w: number; p: number[] }[] = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/streets.json'), 'utf8'));
const segs = streets.flatMap((s) => { const o: { n: string; a: P; b: P; w: number }[] = []; for (let k = 0; k + 3 < s.p.length; k += 2) o.push({ n: s.n, a: [s.p[k], s.p[k + 1]], b: [s.p[k + 2], s.p[k + 3]], w: s.w }); return o; });
const dist = (p: P, a: P, b: P) => { const ex = b[0] - a[0], ez = b[1] - a[1], L = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / L)); return Math.hypot(p[0] - a[0] - ex * t, p[1] - a[1] - ez * t); };
const isAve = (n: string) => /Avenue|Broadway|Americas|Park Avenue|42nd Street|34th Street|23rd Street/.test(n);

const aves = segs.filter((s) => isAve(s.n));
// ---- grid of walls for the rays
/** Ground without a building in the game: measured as if a wall stood there, but hiding nothing. */
const holes = [...new Map(c.buildings.filter((b) => b.historic && b.area > 40 && edgeDistance(...centroid(b.poly[0])) > RIM && stood1974(b, c) !== 'no' && game.reduce((s, g) => s + overlap(b.poly, g.poly), 0) < 0.35 * b.area).map((b) => [b.bin + b.lot + Math.round(b.area), b])).values()];
const lotsOpen = ground.filter((g) => g.kind === 3).map((g) => ({ poly: [g.r] as P[][], c: centroid(g.r), area: area([g.r]) })).filter((l) => l.area > 80 && edgeDistance(...l.c) > RIM && holes.reduce((s, h) => s + overlap(l.poly, h.poly), 0) < 0.3 * l.area);
const things = [...game.map((g) => ({ r: g.poly[0], h: g.heightM })), ...holes.map((h) => ({ r: h.poly[0], h: h.heightM || 15 })), ...lotsOpen.map((l) => ({ r: l.poly[0], h: 15 }))];
const CELL = 20, OX = -2200, OZ = -2700, GW = 200, cells: [number, P, P][][] = new Array(GW * GW), key = (x: number, z: number) => Math.min(GW - 1, Math.max(0, Math.floor((x - OX) / CELL))) * GW + Math.min(GW - 1, Math.max(0, Math.floor((z - OZ) / CELL)));
things.forEach((g, k) => { const r = g.r; r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4) + 1, seen = new Set<number>(); for (let q = 0; q <= n; q++) { const id = key(a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n); if (!seen.has(id)) { seen.add(id); (cells[id] ??= []).push([k, a, b]); } } }); });
// the rays are the slow part: split over processes, and kept in the cache until the buildings change
const shard = process.env.VIS_SHARD ? process.env.VIS_SHARD.split('/').map(Number) : null, SHARDS = 4;
const visKey = crypto.createHash('sha1').update(JSON.stringify(things.map((t) => [t.h, t.r[0], t.r.length]))).digest('hex').slice(0, 12), visFile = path.join(CACHE, `vis_${visKey}.json`), partFile = (k: number) => path.join(CACHE, `vis_${visKey}_${k}.json`);
let score = new Float64Array(things.length), eyeCount = 0;
if (!shard && !fs.existsSync(visFile)) {
  await Promise.all(Array.from({ length: SHARDS }, (_, k) => new Promise<void>((ok, no) => spawn('npx', ['tsx', process.argv[1]], { env: { ...process.env, VIS_SHARD: `${k}/${SHARDS}` }, stdio: ['ignore', 'ignore', 'inherit'] }).on('exit', (e) => (e ? no(new Error(`shard ${k} failed`)) : ok())))));
  for (let k = 0; k < SHARDS; k++) { const d = JSON.parse(fs.readFileSync(partFile(k), 'utf8')); eyeCount += d.eyes; d.score.forEach((v: number, i: number) => (score[i] += v)); fs.unlinkSync(partFile(k)); }
  fs.writeFileSync(visFile, JSON.stringify({ eyes: eyeCount, score: [...score] }));
} else if (!shard) { const d = JSON.parse(fs.readFileSync(visFile, 'utf8')); score = Float64Array.from(d.score); eyeCount = d.eyes; }
if (shard) {
const eyes: { x: number; z: number; w: number }[] = [];
let column = 0;
for (let x = PLAYABLE.minX + 7; x < PLAYABLE.maxX; x += 16) if (column++ % shard[1] === shard[0]) for (let z = PLAYABLE.minZ + 7; z < PLAYABLE.maxZ; z += 16) {
  if (!inPlayable(x, z)) continue;
  if (!ground.some((g) => (g.kind <= 2 || g.kind === 4) && inside(g.r, x, z))) continue;
  if (game.some((g) => Math.abs(g.c[0] - x) < 150 && Math.abs(g.c[1] - z) < 150 && g.minHeight < 3 && inside(g.poly[0], x, z))) continue;
  eyes.push({ x, z, w: aves.some((s) => dist([x, z], s.a, s.b) < 18) ? 2 : 1 });
}
const RAYS = 240, REACH = 420, STEP = CELL / 2.5;
for (const e of eyes) for (let r = 0; r < RAYS; r++) {
  const a = ((r + 0.5) / RAYS) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), hits = new Map<number, number>(); let last = -1;
  for (let t = 0; t < REACH; t += STEP) {
    const id = key(e.x + dx * t, e.z + dz * t); if (id === last) continue; last = id;
    for (const [k, p, q] of cells[id] ?? []) { const ax = p[0] - e.x, az = p[1] - e.z, sx = q[0] - p[0], sz = q[1] - p[1], den = dx * sz - dz * sx; if (Math.abs(den) < 1e-9) continue; const u = (ax * sz - az * sx) / den, s = (ax * dz - az * dx) / den; if (u > 0.1 && s >= 0 && s <= 1 && u < (hits.get(k) ?? Infinity)) hits.set(k, u); }
  }
  let top = 0;
  for (const [k, t] of [...hits].sort((m, n) => m[1] - n[1])) { const el = Math.atan2(things[k].h - 1.65, t); if (el <= top) continue; score[k] += (el - top) * e.w; if (k < game.length) top = el; }
}
fs.writeFileSync(partFile(shard[0]), JSON.stringify({ eyes: eyes.length, score: [...score] }));
process.exit(0);
}
const total = score.subarray(0, game.length).reduce((s, v) => s + v, 0);

// ---- story rooms
const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')) as { b: any[][] }, rooms = new Map<number, { addr: string; story: string[] }>();
for (const b of idx.b) rooms.set(b[0], { addr: b[12], story: [...new Set((b[14] as any[][]).map((u) => u[13]).filter((s) => typeof s === 'string' && s.startsWith('interior.')))] as string[] });

// ---- suspects
interface Row { rank: number; kind: string; id: string; block: number; bbl: number; lots: string; address: string; side: string; area: string; vis: number; x: number; z: number; corner: string; street: string; game: string; records: string; known: string; story: string; front: string; m2: number }
const sideOf = (p: P, poly: P[]) => { // Broadway's both sides belong to the east; the wall within 25 m of its centreline counts as Broadway
  const bw = segs.filter((s) => s.n === 'Broadway'); let d = Infinity, east = true;
  for (const s of bw) for (const q of [p, ...poly]) d = Math.min(d, dist(q, s.a, s.b));
  let best = Infinity; for (const s of bw) { const q = dist(p, s.a, s.b); if (q < best) { best = q; const t = (p[1] - s.a[1]) / (s.b[1] - s.a[1] || 1e-6); east = p[0] > s.a[0] + (s.b[0] - s.a[0]) * t; } }
  return d < 25 || east ? 'east' : 'west';
};
const areaOf = (x: number, z: number) => z < -1440 || x > 213 && z < -1380 ? 'exteriors 4' : z > -330 && x > -330 ? 'exteriors 1' : x > -215 && z <= -330 ? 'exteriors 6' : z < -985 ? 'exteriors 5' : z < -800 || x < -600 && z < -640 ? 'exteriors 2' : z < -330 ? 'exteriors 3' : 'nobody yet (W 21st to W 27th)';
const near = (b: { poly: P[][] }) => c.buildings.map((q) => ({ q, a: overlap(b.poly, q.poly) })).filter((h) => h.a > 12);
const txt = (q: CityBuilding) => `${q.block}/${q.lot}: ${c.pluto.get(q.bbl)?.address && !q.historic ? '' : ''}${q.name ? q.name + ', ' : ''}built ${q.year || '?'}, ${q.heightM ? q.heightM + ' m' : 'height ?'}, ${Math.round(q.area)} m2, gone ${q.demolished || '?'}`;
const lotAt = (p: P) => { let d = Infinity, k = ''; for (const [b, q] of c.plutoPoint) { const e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) { d = e; k = b; } } return k; };
const rowsOut: Row[] = [];
const push = (kind: string, p: { poly: P[][]; c: P; area: number }, g: GameBuilding | null, vis: number, recs: { q: CityBuilding; a: number }[]) => {
  if (edgeDistance(...p.c) < RIM) return;
  const old = [...new Map(recs.filter((r) => r.q.historic && stood1974(r.q, c) !== 'no').map((r) => [r.q.bin + r.q.lot, r])).values()], now = recs.filter((r) => !r.q.historic).sort((a, b) => b.a - a.a)[0];
  const cover = old.reduce((s, r) => s + r.a, 0) / p.area, bbl = now?.q.bbl ?? lotAt(p.c);
  const streetsNear = [...new Set(segs.filter((s) => p.poly[0].some((q) => dist(q, s.a, s.b) < 17)).map((s) => s.n).filter(Boolean))];
  const ave = streetsNear.filter((n) => isAve(n));
  rowsOut.push({ rank: 0, kind, id: g ? String(g.id) : '-', block: +bbl.slice(1, 6), bbl: +bbl.slice(6), lots: [...new Set([...old.map((r) => r.q.lot), ...(old.length ? [] : [+bbl.slice(6)])])].join(' '), address: c.pluto.get(bbl)?.address ?? '', side: sideOf(p.c, p.poly[0]), area: areaOf(...p.c), vis, x: Math.round(p.c[0]), z: Math.round(p.c[1]), corner: streetsNear.some((n) => /Avenue|Broadway|Americas/.test(n)) && streetsNear.some((n) => /Street/.test(n)) ? 'corner' : ave.length ? 'avenue' : streetsNear.length ? 'side street' : 'back', street: streetsNear.join(' + '), game: g ? `${g.floors} fl, ${g.heightM.toFixed(0)} m, ${g.year}, ${g.style}` : 'nothing', records: old.map((r) => txt(r.q)).join(' | '), known: cover > 0.7 ? 'yes' : cover > 0.15 ? 'partly' : 'no', story: g ? rooms.get(g.id)?.story.join(' ') ?? '' : '', front: g ? built[g.id] ? 'front built' : '' : '', m2: Math.round(p.area) });
};
const pct = (k: number) => (100 * score[k]) / total;
const nbSigned = new Set([...c.jobs.values()].flat().filter((j) => j.job_type === 'NB' && /SIGNED OFF/.test(j.job_status_descrp ?? '')).map((j) => j.bin__));
let kept = 0;
game.forEach((g, k) => {
  if (edgeDistance(...g.c) < RIM) return;
  const recs = near(g);
  if (g.standIn) return push('stand-in', g, g, pct(k), recs);
  kept++;
  const now = recs.filter((r) => !r.q.historic).sort((a, b) => b.a - a.a)[0], old = recs.filter((r) => r.q.historic && r.a > 0.35 * g.area && r.q.demolished > 0 && stood1974(r.q, c) !== 'no');
  if (!now || now.a < 0.3 * g.area) {
    if (recs.some((r) => r.q.historic && r.q.demolished >= 2024 && r.a > 0.5 * g.area) || g.area < 40) return; // came down lately and rightly kept, or a part of a roof
    return push(g.restored ? 'restored by hand' : 'shape made from the tax lot', g, g, pct(k), recs);
  }
  if (nbSigned.has(now.q.bin)) return push('kept, but filed as a new building after 1989', g, g, pct(k), recs);
  if (old.length) return push('kept, but an older building on it was demolished later', g, g, pct(k), recs);
  if (now.q.block === 1280 || now.q.block === 781 || (PERIOD_OVERRIDES[now.q.bin] && now.q.bin !== '1015602')) return; // Grand Central, Pan Am, Penn Plaza, Gimbels: dates settled by hand
  const s = stood1974(now.q, c); if (s === '?' && !g.hero) return push(now.q.year > 1974 ? 'years disagree, may have added storeys' : 'no year in any record', g, g, pct(k), recs);
});
// buildings the records say were there and the game leaves out; then the game's open lots with no record at all
holes.forEach((h, k) => push('missing: stood, game has open ground', { poly: h.poly, c: centroid(h.poly[0]), area: h.area }, null, pct(game.length + k), [{ q: h, a: h.area }]));
lotsOpen.forEach((l, k) => push('open lot, no evidence for 1974', l, null, pct(game.length + holes.length + k), []));
rowsOut.sort((a, b) => b.vis - a.vis); rowsOut.forEach((r, k) => (r.rank = k + 1));
const out = path.join(ROOT, 'docs/research/buildings'); fs.mkdirSync(out, { recursive: true });
const cols: (keyof Row)[] = ['rank', 'kind', 'id', 'block', 'bbl', 'lots', 'address', 'side', 'area', 'vis', 'corner', 'street', 'x', 'z', 'm2', 'game', 'known', 'records', 'story', 'front'];
fs.writeFileSync(path.join(out, 'SUSPECTS.csv'), [cols.join(','), ...rowsOut.map((r) => cols.map((k) => { const v = k === 'vis' ? r.vis.toFixed(3) : String(r[k]); return /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }).join(','))].join('\n') + '\n');
const count = (f: (r: Row) => string, rs = rowsOut) => Object.entries(rs.reduce((m, r) => { m[f(r)] = (m[f(r)] ?? 0) + 1; return m; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]);
console.log(`eyes ${eyeCount}, game buildings in area and rim ${kept + rowsOut.filter((r) => r.kind === 'stand-in').length}, suspects ${rowsOut.length}, share of all wall seen ${rowsOut.filter((r) => r.id !== '-').reduce((s, r) => s + r.vis, 0).toFixed(1)}%`);
console.log(count((r) => r.kind), count((r) => r.side), count((r) => r.area), count((r) => `${r.kind} known ${r.known}`), count((r) => r.corner));
// ---- the same by site (one lot of today = one place to research)
const sites = new Map<string, Row[]>(); for (const r of rowsOut) { const k = `${r.block}/${r.bbl}`; (sites.get(k) ?? sites.set(k, []).get(k)!).push(r); }
const list = [...sites.values()].map((rs) => ({ rs, vis: rs.reduce((s, r) => s + r.vis, 0) })).sort((a, b) => b.vis - a.vis);
const short = (q: string) => { const u = [...new Set(q.split(' | ').filter(Boolean))]; return u.slice(0, 5).join('; ') + (u.length > 5 ? `; and ${u.length - 5} more` : ''); };
const line = ({ rs, vis }: { rs: Row[]; vis: number }, k: number) => { const r = rs[0], real = short(rs.map((x) => x.records).filter(Boolean).join(' | ')); return `| ${k + 1} | ${vis.toFixed(2)} | ${r.address || '(no address)'} | ${r.block}/${r.bbl} | ${r.area} | ${rs.slice(0, 4).map((x) => (x.id === '-' ? `open ground (${x.kind.startsWith('missing') ? 'a building stood' : 'no evidence'})` : `${x.id}: ${x.game}${x.kind === 'stand-in' ? '' : ` [${x.kind}]`}`)).join('; ')}${rs.length > 4 ? `; and ${rs.length - 4} more` : ''} | ${real || 'nothing in the city data: needs photographs'} | ${[...new Set(rs.map((x) => x.story).filter(Boolean))].join(' ')}${rs.some((x) => x.front) ? ' front already built' : ''} |`; };
const table = (ls: typeof list) => ['| # | Seen, % | Address today | Block/lot | Owner | Game now | Records say | Notes |', '|---|---|---|---|---|---|---|---|', ...ls.map(line)].join('\n');
const n = (k: string) => rowsOut.filter((r) => r.kind === k).length, inP = rowsOut.filter((r) => inPlayable(r.x, r.z)).length;
fs.writeFileSync(path.join(out, 'SUSPECTS.md'), `# Suspect lots, most visible first

Made by \`tools/research/suspects.ts\`. Every place where the game's building (or gap) is invented or doubtful. All ${rowsOut.length} rows with coordinates: [SUSPECTS.csv](SUSPECTS.csv).
**${rowsOut.length} suspects on ${list.length} sites**, ${inP} of them inside the playable edge, the rest in the 80 m rim. Of all the wall a player sees, ${rowsOut.filter((r) => r.id !== '-').reduce((s, r) => s + r.vis, 0).toFixed(1)}% belongs to a suspect building.

- ${n('stand-in')} stand-ins: year, height, width and style are invented. For ${rowsOut.filter((r) => r.kind === 'stand-in' && r.known !== 'no').length} of them the city's records of demolished buildings give all or part of the real outline.
- ${n('missing: stood, game has open ground')} gaps where the records show a building, demolished 1996 or later, and the game has open ground.
- ${n('open lot, no evidence for 1974')} open lots without any evidence: some may have been parking lots in 1974.
- ${rowsOut.length - n('stand-in') - n('missing: stood, game has open ground') - n('open lot, no evidence for 1974')} kept buildings whose date or height is doubtful.

**How to read it.** "Seen" is the share of all wall seen from ${eyeCount} points on the streets (avenues, 23rd, 34th and 42nd count double); a gap counts as if a wall stood there. "Records say" is what the city's data holds, not yet checked against photographs: a building listed with "built ?" stood when it was demolished and is only probably from before 1974. Buildings lost between 1974 and 1995 are not in that data at all.

## East: Broadway and everything east of it, first 60 sites
${table(list.filter((l) => l.rs[0].side === 'east').slice(0, 60))}

## West of Broadway, first 60 sites
${table(list.filter((l) => l.rs[0].side === 'west').slice(0, 60))}
`);
if (process.argv.includes('--rows')) for (const r of rowsOut.slice(0, 45)) console.log(r.rank, r.vis.toFixed(2) + '%', r.kind, r.id, `${r.block}/${r.lots}`, r.address, r.side, r.area, r.corner, '|', r.game, '|', r.records.slice(0, 160), '|', r.story, r.front);
void box; void area;
