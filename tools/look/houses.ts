/**
 * Which houses each of the look critic's views really shows, and what the building research says about them. Every column of the picture is followed
 * from the camera over the game's own outlines and heights; what stands behind something taller is left out (trees, people and cars are not known here).
 *   npx tsx tools/look/houses.ts --chunks=<public/data/chunks> --rec=<folder with the research json files> --out=<file.json>
 */
import fs from 'node:fs'; import path from 'node:path';
import { readChunk } from '../../src/shared/chunkFormat';
import { SPOTS } from './spotList';
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? '';
const world = JSON.parse(fs.readFileSync(path.join(arg('chunks'), '../world.json'), 'utf8')), CS = world.chunkSize as number;
interface B { id: number; top: number; low: number; e: number[][] }
const all: B[] = [], byId = new Map<number, B>();
for (const f of fs.readdirSync(arg('chunks')).filter((n) => n.endsWith('.bin'))) {
  const b = fs.readFileSync(path.join(arg('chunks'), f)), c = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  for (const h of c.buildings) {
    const e: number[][] = []; for (const r of h.rings) for (let k = 0, n = r.length / 2; k < n; k++) { const m = (k + 1) % n; e.push([r[2 * k] + (c.i + 0.5) * CS, r[2 * k + 1] + (c.j + 0.5) * CS, r[2 * m] + (c.i + 0.5) * CS, r[2 * m + 1] + (c.j + 0.5) * CS]); }
    const o = { id: h.id, top: h.height, low: h.minHeight, e }; all.push(o); byId.set(h.id, o);
  }
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rec = new Map<number, any>();
const walk = (d: string) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) { walk(p); continue; } if (!n.endsWith('.json')) continue;
  const j = JSON.parse(fs.readFileSync(p, 'utf8')); for (const r of Array.isArray(j) ? j : []) for (const id of [r.gameId ?? []].flat()) rec.set(Number(id), { ...r, block: n.replace('.json', '') }); } };
walk(arg('rec'));
const W = 480, H = 270, T = Math.tan(Math.PI / 6), out: unknown[] = [];
for (const name of ['jam_night', ...Object.keys(SPOTS).slice(0, 24)]) {
  const s = SPOTS[name], p = JSON.parse(fs.readFileSync(`docs/look/poses/${name}.json`, 'utf8')).at, yaw = p.yaw * Math.PI / 180, pitch = name === 'jam_night' ? 3.103 * Math.PI / 180 : p.pitch * Math.PI / 180;
  if (s.room) { out.push({ name, room: s.room }); continue; }
  const F = [-Math.sin(yaw), -Math.cos(yaw)], Rt = [Math.cos(yaw), -Math.sin(yaw)], seen = new Map<number, { px: number; d: number; x: number }>();
  const near = all.map((b) => ({ b, d: Math.min(...b.e.map((q) => Math.hypot(q[0] - s.at[0], q[1] - s.at[2]))) })).filter((q) => q.d < 1500);
  for (let u = 0; u < W; u++) {
    const a = ((u + 0.5) / W * 2 - 1) * T * W / H, dx = F[0] + Rt[0] * a, dz = F[1] + Rt[1] * a, hits: [number, B][] = []; // per meter of depth
    for (const { b } of near) { let t = Infinity; for (const [x0, z0, x1, z1] of b.e) { const ex = x1 - x0, ez = z1 - z0, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const qx = x0 - s.at[0], qz = z0 - s.at[2], tt = (qx * ez - qz * ex) / den, w = (qx * dz - qz * dx) / den; if (tt > 0.3 && w >= 0 && w <= 1 && tt < t) t = tt; } if (t < Infinity) hits.push([t, b]); }
    hits.sort((m, n) => m[0] - n[0]); let roof = -Infinity;
    for (const [t, b] of hits) {
      const v = (h: number) => { const ang = Math.atan2(h - s.at[1], t) - pitch; return ang > 1.5 ? 9 : ang < -1.5 ? -9 : Math.tan(ang) / T; }, lo = Math.max(v(b.low), roof, -1), hi = Math.min(v(b.top), 1);
      if (hi > lo) { const q = seen.get(b.id) ?? { px: 0, d: t, x: 0 }, n = (hi - lo) / 2 * H; q.px += n; q.x += n * u / W; q.d = Math.min(q.d, t); seen.set(b.id, q); }
      if (b.low < 3) roof = Math.max(roof, v(b.top));
    }
  }
  // the parts of one house together
  const houses = new Map<string, { ids: number[]; share: number; d: number; x: number; r: any }>(); // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const [id, q] of seen) { const r = rec.get(id), k = r ? `${r.lot} ${r.address}` : `#${id}`, h = houses.get(k) ?? { ids: [], share: 0, d: 1e9, x: 0, r }; h.ids.push(id); h.share += q.px / (W * H) * 100; h.x += q.x / (W * H) * 100; h.d = Math.min(h.d, q.d); houses.set(k, h); }
  out.push({ name, houses: [...houses.values()].sort((m, n) => n.share - m.share).filter((h) => h.share > 0.4).map((h) => ({ ids: h.ids, percent_of_picture: +h.share.toFixed(1), from_left: +(h.x / h.share).toFixed(2), meters: Math.round(h.d), game_height: Math.round(Math.max(...h.ids.map((i) => byId.get(i)!.top))),
    address: h.r?.address ?? null, storeys: h.r?.storeys ?? null, height: h.r?.heightM ?? null, verdict: h.r?.verdict ?? null, front: h.r?.front ?? null, block: h.r?.block ?? null })) });
}
fs.writeFileSync(arg('out'), JSON.stringify(out, null, 1));
console.log(`${all.length} buildings, ${rec.size} ids with a record; 3432 in the game: ${byId.has(3432)}`);
