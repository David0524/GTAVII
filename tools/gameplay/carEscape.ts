/**
 * Getting away by car in real traffic (after sim's tools/sim/escape.ts): an ordinary driver, up to 14 m/s, who brakes for the cars and people before him, pulls round what stands
 * when the lane beside it is free, and runs the lights. Every run has to end: away, or taken. `hunted` (neither after the time) must be 0.
 *   npx tsx tools/gameplay/carEscape.ts [--runs 12] [--minutes 8] [--stars 1,3] [--seed 1974] [--from k] [-v]
 */
import fs from 'node:fs'; import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index.ts'; import { LinkKind, WalkKind } from '../../src/sim/laneFormat.ts'; import { sampleAt } from '../../src/sim/geom.ts';
import { setTerrainData } from '../../src/shared/terrain.ts'; import { Gameplay } from '../../src/gameplay/index.ts';
const ROOT = path.resolve(import.meta.dirname, '../..'), DATA = path.join(ROOT, 'public/data'), args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const RUNS = +arg('runs', '12'), MIN = +arg('minutes', '8'), STARS = arg('stars', '1,3').split(',').map(Number), WAYS = arg('ways', 'car').split(','), SEED = +arg('seed', '1974'), V = args.includes('-v');
const HEAT: Record<number, number> = { 1: 1, 2: 2.3, 3: 3.3, 4: 4.3, 5: 5.2 };
const bin = async (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }; setTerrainData(await bin('terrain.bin'));
const D = path.join(ROOT, 'content/npc_archetypes'), archetypes = fs.readdirSync(D).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')));
const PLACES: [number, number][] = [[-8, -8], [-400, -905], [-625, -1540], [-740, -1158], [-300, -434], [-560, -700], [-877, -1000], [60, -350], [-450, -640], [-610, -1000], [-160, -700], [-880, -600]];
const mul = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
async function run(k: number, star: number, way: string) {
  const sim = new Simulation({ seed: SEED + k, archetypes, maxVehicles: 120, maxPeds: 300, fetchBinary: bin } as any); await sim.load(); sim.setClock(14 * 60 + 30);
  const net = sim.network, g = net.g, rnd = mul(SEED * 31 + k), car = way === 'car', o = [0, 0, 0, 0], [px, pz] = PLACES[k % PLACES.length], pos: [number, number, number] = [px, 0, pz];
  const gp = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } });
  g.walkEdges.forEach((W, e) => { if (W.kind !== WalkKind.Sidewalk) return; const n = W.pts.length / 2, lat = W.side > 0 ? net.walkHi[e] + 1.2 : net.walkLo[e] - 1.2; for (let i = 0; i < n - 1; i++) { const ax = W.pts[i * 2], az = W.pts[i * 2 + 1], dx = W.pts[i * 2 + 2] - ax, dz = W.pts[i * 2 + 3] - az, L = Math.hypot(dx, dz); if (L < 6) continue; const ux = dx / L, uz = dz / L; gp.world.add({ id: `w${e}.${i}`, c: [ax + dx / 2 - uz * lat, 10, az + dz / 2 + ux * lat], h: [L / 2 - (i ? 0 : 1), 10, 0.4], yaw: Math.atan2(-uz, ux), material: 'brick' } as any); } });
  const been: number[] = []; let lat = 0, latT = 0, stood = 0, ed = -1, s = 0, dir = 1, link = -1, ls = 50;
  if (car) { let bd = Infinity; g.links.forEach((L, i) => { if (L.kind !== LinkKind.Lane || net.len[i] < 90) return; const m = (L.pts.length >> 2) * 2, d = Math.hypot(L.pts[m] - px, L.pts[m + 1] - pz); if (d < bd) { bd = d; link = i; } }); }
  else { let bd = Infinity; g.walkEdges.forEach((W, i) => { if (W.kind !== WalkKind.Sidewalk || net.walkLen[i] < 50) return; const m = (W.pts.length >> 2) * 2, d = Math.hypot(W.pts[m] - px, W.pts[m + 1] - pz); if (d < bd) { bd = d; ed = i; } }); s = net.walkLen[ed] / 2; }
  const put = () => { if (car) { sampleAt(g.links[link].pts, net.cum[link], ls, o); o[0] -= o[3] * lat; o[1] += o[2] * lat; } else { sampleAt(g.walkEdges[ed].pts, net.walkCum[ed], s, o); if (dir < 0) { o[2] *= -1; o[3] *= -1; } } pos[0] = o[0]; pos[2] = o[1]; }; put();
  gp.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [pos[0], 1.5, pos[2]], dir: [0, 0, -1] }) }); gp.bindSim(sim as any); const P = gp.policeSys;
  let v = 0, inside = false; const tick = () => { sim.setExternalActors([{ id: 'player', x: pos[0], z: pos[2], vx: o[2] * v, vz: o[3] * v, radius: car ? 2.6 : 0.3, kind: car ? 'vehicle' : 'player' } as any]); sim.update(SIM_DT, { x: pos[0], z: pos[2] }); gp.setContext({ speed: v, sprinting: !car && v > 4, vehicleYaw: car ? Math.atan2(-o[2], -o[3]) : 0, indoors: inside, indoorsPublic: inside } as any); gp.update(SIM_DT); };
  if (car) gp.setContext({ vehicle: { id: 'stolen', vclass: 'sedan', colour: '#5a3a22' } }); for (let i = 0; i < 8 / SIM_DT; i++) tick();
  let taken = false; P.on('arrested' as any, () => { taken = true; });
  const back = car ? 35 : 20, cop = gp.registerPolice(car ? 'radio_car' : 'foot', P.precinctAt(pos[0], pos[2]).id, pos[0] - o[2] * back, pos[2] - o[3] * back, { corrupt: 0 }); cop.yaw = Math.atan2(-o[2], -o[3]);
  gp.crime(car ? 'carjack' : 'assault', { visible: true, noise: 10 }); let t = 0; for (; t < 12 && !P.reports.some((r) => r.perp === 'player'); t += SIM_DT) tick();
  const rep = P.reports.find((r) => r.perp === 'player'); if (!rep) return { res: 'none', t: 0, seen: 0, near: 0, units: 0 }; rep.heat = HEAT[star];
  let unseen = 0, seenT = 0, near = Infinity, units = 0; const N = MIN * 60 / SIM_DT;
  for (let i = 0; i < N; i++) {
    t = i * SIM_DT; const ph = P.phase('player'); if (taken) return { res: 'taken', t, seen: seenT / Math.max(1, t), near, units }; if (ph === 'none') return { res: 'away', t, seen: seenT / Math.max(1, t), near, units };
    const U = [...P.units.values()].filter((u) => u.state !== 'down' && u.state !== 'leave'), on = ph === 'pursuit' || ph === 'spotted'; units = Math.max(units, U.filter((u) => u.state !== 'post').length); near = Math.min(near, ...U.map((u) => Math.hypot(u.x - pos[0], u.z - pos[2])));
    if (on) { unseen = 0; seenT += SIM_DT; inside = false; } else unseen += SIM_DT; if (way === 'door' && unseen > 3) inside = true;
    if (car) {
      const free = (off: number, L: number) => { let d = L; const look = (x: number, z: number, half: number) => { const dx = x - pos[0], dz = z - pos[2], a = dx * o[2] + dz * o[3], b = -dx * o[3] + dz * o[2]; if (a > 0.5 && a < d + half + 2.4 && Math.abs(b - off) < 1.75) d = Math.max(0, a - half - 2.4); };
        for (const w of sim.vehicles) look(w.x, w.z, 2.4); for (const q of sim.peds) look(q.x, q.z, 0.3); return d; };
      const gap = free(0, 40), want = Math.min(14, Math.max(0, (gap - 1.2) * 0.9)); v += Math.max(-8 * SIM_DT, Math.min(3 * SIM_DT, want - v)); if (v < 0.05) v = 0; stood = v < 1 ? stood + SIM_DT : 0;
      if (stood > 1.2 && gap < 6) for (const c of [3.2, -3.2, 0]) if (Math.abs(c - lat) > 1 && free(c - lat, 12) > 9) { latT = c; stood = 0; break; } if (latT && free(-lat, 25) > 22) latT = 0; { const m = latT - lat, k = Math.max(0.6, v * 0.25) * SIM_DT; lat += Math.max(-k, Math.min(k, m)); if (Math.abs(m) > 0.2 && v < 1.5 && free(m > 0 ? 1.2 : -1.2, 5) > 2) v = 1.5; }
      ls += v * SIM_DT; while (ls > net.len[link]) { ls -= net.len[link]; const L = g.links[link]; been.push(link); if (been.length > 40) been.shift();
        // on to where he has not just been, as somebody who runs from them would (it went round one block of 130 m for five minutes)
        const fresh = [...L.next].filter((q) => !been.includes(q)), from = L.kind === LinkKind.Lane ? (fresh.length ? fresh : [...L.next]) : [...L.next]; let nx = from.length ? from[L.kind === LinkKind.Lane ? Math.floor(rnd() * from.length) : 0] : -1; if (nx < 0 || !g.links[nx]) { const e = L.pts.length - 2; let b = 1600; nx = link; g.links.forEach((M, j) => { if (j === link || M.kind !== LinkKind.Lane || been.includes(j)) return; const d = (M.pts[0] - L.pts[e]) ** 2 + (M.pts[1] - L.pts[e + 1]) ** 2; if (d < b) { b = d; nx = j; } }); } link = nx; } put(); }
    else { v = inside ? 0 : on ? (gp.canSprint() ? 5 : 3.2) : 1.4; s += dir * v * SIM_DT;
      if (s < 0 || s > net.walkLen[ed]) { const E = g.walkEdges[ed], at = dir > 0 ? E.b : E.a, hx = o[2], hz = o[3]; let best = -1, bs = -Infinity, bn = -1;
        for (const [e2, n2] of net.walkAdj[at]) { if (e2 === ed && net.walkAdj[at].length > 1) continue; const A = g.walkNodes[at], B = g.walkNodes[n2], L = Math.hypot(B.x - A.x, B.z - A.z) || 1, ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, straight = ux * hx + uz * hz; let sc = rnd() * 4;
          if (way === 'straight') sc += straight * 60; else { const C = U.filter((u) => { const dx = u.x - pos[0], dz = u.z - pos[2], d = Math.hypot(dx, dz); return d < 60 && (d < 1 || !gp.world.ray([pos[0], 1.6, pos[2]], [dx / d, 0, dz / d], d - 0.5)); }), tx = A.x + ux * 40, tz = A.z + uz * 40; sc += C.length ? Math.min(60, ...C.map((u) => Math.hypot(u.x - tx, u.z - tz))) : 60; if (Math.abs(straight) < 0.5) sc += 20; if (straight < -0.5) sc -= 40; }
          if (sc > bs) { bs = sc; best = e2; bn = at; } }
        ed = best; const F = g.walkEdges[ed]; dir = F.a === bn ? 1 : -1; s = dir > 0 ? 0.01 : net.walkLen[ed] - 0.01; } put(); }
    tick(); if (V && i % 300 === 0) console.log(`   ${t.toFixed(0)} ${ph} heat ${P.reports[0]?.heat.toFixed(2)} v ${v.toFixed(1)} ` + U.map((u) => `${u.kind}:${u.state}@${Math.hypot(u.x - pos[0], u.z - pos[2]).toFixed(0)}${process.env.WHERE && u.kind !== 'foot' ? `(v${u.speed.toFixed(0)} to ${u.target ? Math.hypot(u.x - u.target[0], u.z - u.target[1]).toFixed(0) : '-'} | t->him ${u.target ? Math.hypot(pos[0] - u.target[0], pos[2] - u.target[1]).toFixed(0) : '-'})` : ''}`).join(' '));
  }
  return { res: 'hunted', t: MIN * 60, seen: seenT / (MIN * 60), near, units };
}
for (const way of WAYS) for (const star of STARS) { const R: Awaited<ReturnType<typeof run>>[] = []; for (let k = +arg("from","0"); k < RUNS; k++) { const r = await run(k, star, way); R.push(r); if (V) console.log(way, star, k, JSON.stringify(r)); } const n = (x: string) => R.filter((r) => r.res === x).length, med = (x: string) => { const a = R.filter((r) => r.res === x).map((r) => r.t).sort((p, q) => p - q); return a.length ? a[a.length >> 1].toFixed(0) + ' s' : '-'; };
  console.log(`${way.padEnd(9)} ${star} star: away ${n('away')}/${RUNS} (median ${med('away')}), taken ${n('taken')} (${med('taken')}), hunted ${n('hunted')}, no case ${n('none')}; on him ${(100 * R.reduce((a, r) => a + r.seen, 0) / RUNS).toFixed(0)}%, most units ${Math.max(...R.map((r) => r.units))}`); }
process.exit(0);
