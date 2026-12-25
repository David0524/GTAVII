// Mission agents (src/sim/agents.ts): live quarries, tails and pursuers against a scripted player who jogs, sprints
// (9 s of wind, as gameplay's stamina) or drives, on the hack o6b corner and others. Checked: deterministic by seed; no
// extra people; the quarry stays on the street, keeps moving and is caught by a player who chases well, not one who
// stands still; pursuers lose a player who gets out of sight; tails notice; CPU per agent.
// npx tsx tools/sim/agents.ts [--seed 1974] [-v]
import fs from 'node:fs';
import path from 'node:path';
import { Simulation, SIM_DT, type AgentSpec } from '../../src/sim/index.ts';
import { setTerrainData } from '../../src/shared/terrain.ts';

const DATA = path.resolve('public/data');
const fetchBinary = async (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };

/** A player who chases (walk 1.5, run 3.4, sprint 6.0): along the sidewalks and across streets (its own sim-side pursuer body would cheat; this one is
 *  a bare actor steered at the quarry's recent track, as a person following someone runs where he ran). */
class Runner {
  vx = 0; vz = 0; stam = 100; spent = false; track: [number, number][] = [];
  constructor(public x: number, public z: number) {}
  step(h: number, q: { x: number; z: number }, max = 6.0, jog = 3.4) {
    const l = this.track[this.track.length - 1]; if (!l || Math.hypot(l[0] - q.x, l[1] - q.z) > 1) this.track.push([q.x, q.z]);
    const direct = Math.hypot(q.x - this.x, q.z - this.z) < 9;
    while (this.track.length > 1 && (direct || Math.hypot(this.track[0][0] - this.x, this.track[0][1] - this.z) < 1.5)) this.track.shift();
    const t = direct ? [q.x, q.z] : this.track[0], dx = t[0] - this.x, dz = t[1] - this.z, d = Math.hypot(dx, dz) || 1;
    const sp = Math.min(this.spent ? jog : max, d / h); // (gameplay's stamina.ts: 11 a second, +2 running, sprint again from 30%)
    this.stam += this.spent ? 2 * h : -11 * h; if (this.stam <= 0) this.spent = true; else if (this.stam >= 30) this.spent = false;
    this.vx = dx / d * sp; this.vz = dz / d * sp; this.x += this.vx * h; this.z += this.vz * h;
  }
}

export async function runAgentsTest(seed: number, verbose = false, cars = true) {
  const problems: string[] = [], report: any = {};
  const make = async (hour: number) => { const s = new Simulation({ seed, maxVehicles: 150, maxPeds: 500, fetchBinary }); await s.load(); s.setClock(hour * 60); return s; };
  const actor = (r: { x: number; z: number; vx: number; vz: number }, car = false) => [{ id: 'player', x: r.x, z: r.z, vx: r.vx, vz: r.vz, radius: car ? 2.2 : 0.4, kind: 'player' as const }];
  const warm = (s: Simulation, x: number, z: number, t = 8) => { for (let k = 0; k < t / SIM_DT; k++) { s.setExternalActors(actor({ x, z, vx: 0, vz: 0 })); s.setView(x, z, 0, -1); s.update(SIM_DT, { x, z }); } };
  // W 42nd St & 8th Ave (hack o6b), and two more corners
  const probe = await make(20);
  const net = (probe as any).net, corner = (a: RegExp, b: RegExp) => {
    for (const j of net.g.junctions) { const n = j.arms.map((m: any) => net.roadName(m.road)); if (n.some((q: string) => a.test(q)) && n.some((q: string) => b.test(q))) return { x: j.x + 10, z: j.z + 9 }; } return null; };
  const spots = [['hack o6b: W 42nd & 8th', corner(/^West 42nd/, /^(8th|Eighth) Avenue/)], ['W 34th & 6th', corner(/^West 34th/, /^(6th|Sixth) Avenue|Avenue of the Americas/)], ['23rd & 7th', corner(/^West 23rd/, /^(7th|Seventh) Avenue/)]] as const;
  report.foot = [];
  // bodies: how far a mission car's box reaches into any other car's (separating axes)
  const dig = { worst: 0, steps: 0, at: '' };
  const bodies = (s: Simulation, id: number, what: string) => {
    const V = s.debugAgents().vehicles as any[], v = V.find((q) => q.id === id); if (!v) return;
    for (const w of V) { if (w === v || !w.alive || Math.hypot(w.x - v.x, w.z - v.z) > 14) continue;
      const dx = w.x - v.x, dz = w.z - v.z; let pen = Infinity;
      for (const y of [v.yaw, v.yaw + Math.PI / 2, w.yaw, w.yaw + Math.PI / 2]) { const ax = -Math.sin(y), az = -Math.cos(y), half = (q: any) => Math.abs(-Math.sin(q.yaw) * ax - Math.cos(q.yaw) * az) * q.len / 2 + Math.abs(Math.cos(q.yaw) * ax - Math.sin(q.yaw) * az) * q.wid / 2; pen = Math.min(pen, half(v) + half(w) - Math.abs(dx * ax + dz * az)); }
      if (pen > 0.15) { dig.steps++; if (pen > dig.worst) { dig.worst = +pen.toFixed(2); dig.at = `${what} ${v.state} into ${w.vclass} ${w.state} at ${v.x.toFixed(0)},${v.z.toFixed(0)}`; } } }
  };
  const hash = (s: Simulation) => { let h = 7; for (const p of s.debugAgents().peds) h = (Math.imul(h, 31) + ((p.x * 100) | 0) + ((p.z * 100) | 0) * 7) | 0; return h >>> 0; };
  const footChase = async (at: { x: number; z: number }, chase: boolean, T: number, spec: Partial<AgentSpec> = {}) => {
    const s = await make(20); warm(s, at.x, at.z);
    const n0 = s.debugAgents().peds.length, id = s.startAgent({ id: 'q', role: 'quarry', body: 'foot', x: at.x + 6, z: at.z, cast: 'npc.fare_runner', ...spec });
    const added = s.debugAgents().peds.length - n0, r = new Runner(at.x, at.z); let caught = -1, stuck = 0, stuckMax = 0, far = 0, dist = 0, off = 0, corners = 0, ly = 0, cornered = 0, vis = 0, n = 0, seen: number[] = [], toRoute = Infinity;
    for (let k = 0; k < T / SIM_DT; k++) {
      const q = s.agentStates[0]; if (!q) { off = -1; break; }
      if (chase) { if (k * SIM_DT > 1.5) r.step(SIM_DT, q); } else { r.vx = r.vz = 0; }
      s.setExternalActors(actor(r)); s.setView(r.x, r.z, q.x - r.x, q.z - r.z); s.update(SIM_DT, { x: r.x, z: r.z });
      const w = s.agentStates[0]; if (!w) { off = -1; break; }
      if (spec.route) toRoute = Math.min(toRoute, Math.hypot(w.x - spec.route[0].x, w.z - spec.route[0].z));
      n++; if (w.visible) vis++; dist += w.speed * SIM_DT; far = Math.max(far, w.distance); if (w.speed < 0.3) { stuck += SIM_DT; stuckMax = Math.max(stuckMax, stuck); } else stuck = 0; if (w.cornered) cornered += SIM_DT;
      if (Math.abs(Math.atan2(Math.sin(w.yaw - ly), Math.cos(w.yaw - ly))) > 1.2 && k % 15 === 0) corners++; if (k % 15 === 0) ly = w.yaw;
      if (k % 90 === 0) seen.push(Math.round(w.distance));
      if (w.distance < 4 && k * SIM_DT > 3) { caught = k * SIM_DT; break; }
    }
    return { id, added, toRoute: Math.round(toRoute), caught: +caught.toFixed(1), far: +far.toFixed(0), ran: +dist.toFixed(0), stuckMax: +stuckMax.toFixed(1), cornered: +cornered.toFixed(1), corners, visible: +(vis / n).toFixed(2), off, d3s: seen.join(' '), hash: hash(s) };
  };
  for (const [name, at] of spots) {
    if (!at) { problems.push(`no corner ${name}`); continue; }
    const c = await footChase(at, true, 120), still = await footChase(at, false, 40);
    report.foot.push({ name, chased: c, stood: { far: still.far, stuckMax: still.stuckMax, caught: still.caught } });
    if (c.id < 0 || c.added !== 1) problems.push(`${name}: quarry not placed, or ${c.added} people added`);
    if (c.off) problems.push(`${name}: quarry vanished`);
    if (c.caught < 6 || c.caught > 110) problems.push(`${name}: a good chase ends at ${c.caught} s (wanted 6-110)`);
    if (c.stuckMax > 2.5) problems.push(`${name}: quarry stood still ${c.stuckMax} s mid-chase`);
    if (still.caught >= 0 || still.far < 80) problems.push(`${name}: a player who stands still kept him (furthest ${still.far} m)`);
  }
  { // hack o6b as gameplay runs it: from the cab at 42nd & 8th, making for 8th & W 38th
    const at = spots[0][1]!, to = corner(/^West 38th/, /^(8th|Eighth) Avenue/)!, ex = { route: [to], x: at.x, z: at.z + 7 }, go = await footChase(at, false, 90, ex), c = await footChase(at, true, 120, ex); // (out of the door on the downtown side)
    report.o6b = { chased: c, stood: { far: go.far, nearestTo38th: go.toRoute } };
    if (c.caught < 6 || c.caught > 110) problems.push(`o6b: a good chase ends at ${c.caught} s`); if (go.toRoute > 140) problems.push(`o6b: never made for 38th St (nearest ${go.toRoute} m)`);
  }
  { const at = spots[0][1]!; const a = await footChase(at, true, 30), b = await footChase(at, true, 30); report.determinism = [a.hash, b.hash]; if (a.hash !== b.hash) problems.push('foot chase not deterministic'); }
  if (cars) { // quarry by car: the player's car drives its track at up to 17 m/s
    const at = spots[1][1]!, s = await make(20); warm(s, at.x, at.z);
    const id = s.startAgent({ id: 'car', role: 'quarry', body: 'car', x: at.x, z: at.z, vclass: 'sedan' }); const c0 = s.agentStates[0], r = new Runner(c0.x + Math.sin(c0.yaw) * 14, c0.z + Math.cos(c0.yaw) * 14); let far = 0, dist = 0, stuck = 0, stuckMax = 0, links = new Set<number>(), caught = -1, off = false; const seen: number[] = [];
    const h0 = s.debugAgents().core.stats.vehCollisions, ph0 = s.debugAgents().core.stats.pedHits;
    for (let k = 0; k < 90 / SIM_DT; k++) {
      const q = s.agentStates[0]; if (!q) { off = true; break; } if (k * SIM_DT > 3 && q.distance > 9) r.step(SIM_DT, q, 15, 15); else r.vx = r.vz = 0;
      s.setExternalActors(actor(r, true)); s.setView(r.x, r.z, q.x - r.x, q.z - r.z); s.update(SIM_DT, { x: r.x, z: r.z });
      const w = s.agentStates[0]; if (!w) { off = true; break; } far = Math.max(far, w.distance); dist += w.speed * SIM_DT; if (w.speed < 0.3) { stuck += SIM_DT; stuckMax = Math.max(stuckMax, stuck); } else stuck = 0; if (k % 150 === 0) seen.push(Math.round(w.distance));
      const v = s.debugAgents().vehicles.find((q2) => q2.id === id); if (v) links.add(v.link); bodies(s, id, `quarry ${(k * SIM_DT).toFixed(1)} s`); if (caught < 0 && w.distance < 6 && k * SIM_DT > 8) caught = k * SIM_DT;
    }
    const st = s.debugAgents().core.stats;
    report.car = { id, ran: Math.round(dist), far: Math.round(far), stuckMax: +stuckMax.toFixed(1), blocks: links.size, reached: +caught.toFixed(1), d5s: seen.join(' '), collisions: st.vehCollisions - h0, pedHits: st.pedHits - ph0 };
    if (id < 0 || off) problems.push('car quarry not placed or vanished'); if (dist < 350) problems.push(`car quarry only drove ${dist.toFixed(0)} m in 90 s`);
    if (st.vehCollisions - h0 > 0 || st.pedHits - ph0 > 0) problems.push(`car quarry drove through someone: ${JSON.stringify(report.car)}`);
  }
  if (cars) { // difficulty: each level drives further than the one below it, and all of them do something worth watching; and the same seed gives the same chase
    const run = async (level: 'easy' | 'normal' | 'hard', T = 60) => {
      const at = spots[1][1]!, s = await make(20); warm(s, at.x, at.z); const ev: Record<string, number> = {}; s.on('chaseMoment', (e) => { ev[e.what] = (ev[e.what] ?? 0) + 1; });
      const id = s.startAgent({ id: 'l', role: 'quarry', body: 'car', x: at.x, z: at.z, vclass: 'sedan', level }), c0 = s.agentStates[0], r = new Runner(c0.x + Math.sin(c0.yaw) * 14, c0.z + Math.cos(c0.yaw) * 14); let dist = 0, near = 0, top = 0, far = 0;
      for (let k = 0; k < T / SIM_DT; k++) { const q = s.agentStates[0]; if (!q) break; if (k * SIM_DT > 2 && q.distance > 9) r.step(SIM_DT, q, 15, 15); else r.vx = r.vz = 0;
        s.setExternalActors(actor(r, true)); s.setView(r.x, r.z, q.x - r.x, q.z - r.z); s.update(SIM_DT, { x: r.x, z: r.z }); const w = s.agentStates[0]; if (!w) break; dist += w.speed * SIM_DT; top = Math.max(top, w.speed); far = Math.max(far, w.distance); if (w.distance < 12) near += SIM_DT; bodies(s, id, `${level} ${(k * SIM_DT).toFixed(1)} s`); }
      const st = s.debugAgents().core.stats; return { ran: Math.round(dist), top: +top.toFixed(1), furthest: Math.round(far), within12m: Math.round(near), moments: ev, pedHits: st.pedHits, x: s.agentStates[0]?.x };
    };
    const lv = { easy: await run('easy'), normal: await run('normal'), hard: await run('hard') }, again = await run('normal'); report.levels = lv;
    if (again.x !== lv.normal.x) problems.push('same seed, different chase'); if (!(lv.easy.top < lv.normal.top && lv.normal.top < lv.hard.top)) problems.push(`difficulty: top speeds ${lv.easy.top}, ${lv.normal.top}, ${lv.hard.top}`);
    if (lv.easy.within12m < 10 || lv.normal.within12m < 3) problems.push(`difficulty: never catchable: ${lv.easy.within12m}, ${lv.normal.within12m} s within 12 m`);
    for (const [k, r] of Object.entries(lv)) { if (Object.values(r.moments).reduce((a, b) => a + b, 0) < 4) problems.push(`${k} chase is dull: ${JSON.stringify(r.moments)}`); if (r.pedHits) problems.push(`${k} chase hit someone`); }
  }
  for (const body of cars ? (['foot', 'car'] as const) : (['foot'] as const)) { // pursuer: comes for you; loses you once you're out of sight
    const at = spots[0][1]!, s = await make(20); warm(s, at.x, at.z); s.enableDebugDriver(true); // (by car: the player drives off up the avenue in the traffic, not hurrying)
    if (body === 'car') s.startAgent({ id: 'me', role: 'driver', ghost: true, body, x: at.x, z: at.z, vclass: 'taxi', route: [{ x: at.x - 5, z: at.z - 700 }] });
    const me0 = s.agentStates[0]; // (by car: it pulls out behind the player's)
    s.startAgent({ id: 'p', role: 'pursuer', body, x: me0 ? me0.x + Math.sin(me0.yaw) * 40 : at.x + 45, z: me0 ? me0.z + Math.cos(me0.yaw) * 40 : at.z + 2 }); let min = Infinity, lost = -1, sum = 0, n = 0; const r = { x: at.x, z: at.z, vx: 0, vz: 0 }; const ev: string[] = []; s.on('missionAgent', (e) => ev.push(`${e.id}:${e.what}`));
    const T1 = body === 'foot' ? 25 : 60;
    for (let k = 0; k < (T1 + 60) / SIM_DT; k++) { const T = k * SIM_DT, me = s.agentStates.find((w) => w.id === 'me');
      if (me && T < T1) { r.x = me.x; r.z = me.z; r.vx = -Math.sin(me.yaw) * me.speed; r.vz = -Math.cos(me.yaw) * me.speed; } else if (Math.abs(T - T1) < SIM_DT / 2) { r.vx = r.vz = 0; r.x -= 60; r.z += 50; if (me) s.stopAgent('me'); s.setAgentSight('p', false); } // (gone: into a building mid-block)
      s.setExternalActors([...actor(r, !!me), { id: 'far', x: at.x - 100, z: at.z - 1400, vx: 0, vz: 0, radius: 0.4, kind: 'vehicle' as const }]); s.setView(r.x, r.z, 1, 0); s.update(SIM_DT, { x: r.x, z: r.z });
      const w = s.agentStates.find((q) => q.id === 'p'); if (!w) break; if (body === 'car') bodies(s, w.agentId, `pursuer ${T.toFixed(1)} s`); if (T < T1) { min = Math.min(min, w.distance); if (T > 15) { sum += w.distance; n++; } } if (w.state === 'lost' && lost < 0) lost = T; }
    (report.pursuer ??= {})[body] = { closest: +min.toFixed(1), meanAfter15s: Math.round(sum / n), lostAt: +lost.toFixed(1), ev };
    if (min > (body === 'foot' ? 2.5 : 20)) problems.push(`pursuer (${body}) never got near: ${min.toFixed(1)} m`); if (lost < T1) problems.push(`pursuer (${body}) never lost a player out of sight (or too soon): ${lost}`);
  }
  for (const crowd of [true, false]) { // tail: breathing down his neck he notices; from 25 m behind he doesn't, and he gets there
    const at = spots[0][1]!, s = await make(20); warm(s, at.x, at.z); const ev: string[] = []; s.on('missionAgent', (e) => ev.push(e.what)); const r = new Runner(at.x - (crowd ? 0 : 20), at.z);
    s.startAgent({ id: 't', role: 'tail', body: 'foot', x: at.x + 6, z: at.z, route: [{ x: at.x + 90, z: at.z + 30 }, { x: at.x + 190, z: at.z + 4 }] }); let peak = 0;
    for (let k = 0; k < 240 / SIM_DT; k++) { const q = s.agentStates[0]; const gap = crowd ? 4 : 24; if (q.distance > gap) r.step(SIM_DT, q, 2.2, 2.2); else r.vx = r.vz = 0;
      s.setExternalActors(actor(r)); s.setView(r.x - 2, r.z, q.x - r.x, q.z - r.z + (crowd ? 0 : 8)); s.update(SIM_DT, { x: r.x, z: r.z }); const w = s.agentStates[0]; peak = Math.max(peak, w.notice); if (w.state === 'made' || w.state === 'arrived') break; }
    const w = s.agentStates[0]; (report.tail ??= {})[crowd ? 'close' : 'back'] = { state: w.state, peak: +peak.toFixed(2), ev };
    if (crowd ? w.state !== 'made' : w.state !== 'arrived') problems.push(`tail, player ${crowd ? '4 m' : '24 m'} behind: ${w.state} (notice ${peak.toFixed(2)})`);
  }
  { // the cab chase: the player drives up beside him, jumps out (1.2 s) and runs. He isn't caught in the first few strides, and he is catchable
    const o = spots[0][1]!, at = { x: o.x + 10, z: o.z + 9 }, s = await make(20), r = { x: at.x - 4, z: at.z, vx: 0, vz: 0 }; warm(s, at.x, at.z); let out = -1, caught = -1, stam = 100, spent = false, back = 0; s.on('missionAgent', (e) => { if (e.what === 'doubledBack') back++; });
    s.startAgent({ id: 'f', role: 'quarry', body: 'foot', x: at.x, z: at.z + 12, route: [corner(/^West 38th/, /^(8th|Eighth) Avenue/)!] });
    for (let k = 0; k < 140 / SIM_DT; k++) { const T = k * SIM_DT, q = s.agentStates[0]; if (!q) break; const dx = q.x - r.x, dz = q.z - r.z, d = Math.hypot(dx, dz) || 1; let v = 0;
      if (out < 0) { r.x = q.x - 5; /* (the kerb lane, west of his sidewalk) */ v = T < 3 ? 0 : Math.min(12, (T - 3) * 3.5); r.vx = 0; r.vz = Math.abs(dz) > 1 ? Math.sign(dz) * v : 0; if (T > 6 && d < 9) { out = T; r.x += dx / d * 1.6; r.z += dz / d * 1.6; } }
      else { v = T < out + 1.2 ? 0 : spent ? 3.4 : 6; if (v) stam += (spent ? 2 : -11) * SIM_DT; if (stam <= 0) spent = true; else if (stam > 30) spent = false; r.vx = dx / d * v; r.vz = dz / d * v; if (d < 2.5 && T > out + 1.2) { caught = T; break; } }
      r.x += r.vx * SIM_DT; r.z += r.vz * SIM_DT; s.setExternalActors(actor(r, out < 0)); s.setView(r.x, r.z, dx, dz); s.update(SIM_DT, { x: r.x, z: r.z }); }
    report.cab = { jumpedOut: +out.toFixed(1), onFoot: +(caught - out).toFixed(1), doubledBack: back }; if (out < 0 || caught < 0 || caught - out < 30) problems.push(`cab chase: ${JSON.stringify(report.cab)}`);
  }
  { // tail from the Hotel Corwin along W 31st, by Broadway, in the evening (gameplay's M26 o8: a cart filled the narrow sidewalk and he never got there)
    const s = await make(20), c = (a: RegExp, b: RegExp) => { const q = corner(a, b)!; return { x: q.x - 10, z: q.z - 9 }; }, at = { x: -289.9, z: -680.1 }, r = new Runner(at.x, at.z); warm(s, at.x, at.z); let T = 0, walked = 0, lx = NaN, lz = 0;
    s.startAgent({ id: 't', role: 'tail', body: 'foot', oblivious: true, x: at.x + 8, z: at.z, route: [c(/^West 31st/, /^Broadway/), c(/^West 31st/, /^(5th|Fifth) Avenue/)] });
    for (; T < 420; T += SIM_DT) { const q = s.agentStates[0]; if (!q || q.state === 'arrived') break; if (lx === lx) walked += Math.hypot(q.x - lx, q.z - lz); lx = q.x; lz = q.z;
      if (q.distance > 12) r.step(SIM_DT, q, 2.2, 2.2); else r.vx = r.vz = 0; s.setExternalActors(actor(r)); s.setView(r.x, r.z, q.x - r.x, q.z - r.z); s.update(SIM_DT, { x: r.x, z: r.z }); }
    report.tailCorwin = { seconds: Math.round(T), walked: Math.round(walked), state: s.agentStates[0]?.state }; if (s.agentStates[0]?.state !== 'arrived' || walked > 400) problems.push(`tail from the Corwin: ${JSON.stringify(report.tailCorwin)}`);
  }
  { // tail, someone planted dead in his way every 12 s: he steps round and gets there, the short way (gameplay's M4 o2)
    const s = await make(20), r = { x: -806, z: -1142, vx: 0, vz: 0 }; warm(s, r.x, r.z); let last = 0, near = 0, walked = 0, t = 0;
    s.startAgent({ id: 't', role: 'tail', body: 'foot', oblivious: true, x: -788.8, z: -1136.3, route: [{ x: -606.7, z: -1071.7 }, { x: -605.5, z: -992.1 }] });
    for (; t < 480; t += SIM_DT) { const q = s.agentStates[0]; if (!q || q.state === 'arrived') break; near = q.distance < 1.2 && s.peds.find((p) => p.id === q.agentId)?.state !== 'waitCross' ? near + SIM_DT : 0; /* (at a red light he'd stand there anyway) */ (report.tailBlocked ??= { held: 0 }).held = Math.max(report.tailBlocked.held, +near.toFixed(1)); walked += q.speed * SIM_DT;
      if (t - last > 12 && q.speed > 1) { last = t; r.x = q.x - Math.sin(q.yaw) * 2.5; r.z = q.z - Math.cos(q.yaw) * 2.5; } s.setExternalActors(actor(r)); s.setView(r.x, r.z, 0, 1); s.update(SIM_DT, { x: r.x, z: r.z }); }
    const w = s.agentStates[0]; Object.assign(report.tailBlocked, { state: w?.state ?? 'gone', t: Math.round(t), walked: Math.round(walked) });
    if (w?.state !== 'arrived' || walked > 480 || report.tailBlocked.held > 8) problems.push(`tail with someone in his way: ${JSON.stringify(report.tailBlocked)}`);
  }
  for (const wait of [0, 1]) { // tackled (gameplay: setGoal act 'tackled', then stopAgent hold): down about 4 s, up, and he stays there
    const at = spots[0][1]!, s = await make(20), r = new Runner(at.x, at.z); warm(s, at.x, at.z); const id = s.startAgent({ id: 'k', role: 'quarry', body: 'foot', x: at.x + 6, z: at.z }); let down = 0, up = 0, moved = 0, slid = 0, v0 = 0, turned = 0, yaw = 0, biggest = 0, px = 0, pz = 0, x = 0, z = 0;
    for (let k = 0; k < 40 / SIM_DT; k++) { const T = k * SIM_DT, q = s.agentStates[0]; if (T < 8) r.step(SIM_DT, q, 5, 5); else r.vx = r.vz = 0;
      if (k === Math.round(8 / SIM_DT)) { const b = s.debugAgents().peds.find((p) => p.id === id)!; v0 = b.v; yaw = b.yaw; s.setGoal(id, { act: 'tackled' }); px = x = b.x; pz = z = b.z; } if (k === Math.round(8 / SIM_DT) + wait) s.stopAgent('k', 'hold');
      s.setExternalActors(actor(r)); s.setView(r.x, r.z, 1, 0); s.update(SIM_DT, { x: r.x, z: r.z }); if (T >= 8) { const st = s.peds.find((p) => p.id === id)?.state; if (st === 'down') down += SIM_DT; else if (st === 'getUp') up += SIM_DT; const w = s.debugAgents().peds.find((p) => p.id === id); if (!w || !s.agentStates[0]) { moved = 999; continue; } biggest = Math.max(biggest, Math.hypot(w.x - px, w.z - pz)); px = w.x; pz = w.z; if (T < 8.7) { slid = Math.hypot(w.x - x, w.z - z); if (T > 8.65) { x = w.x; z = w.z; } } else moved = Math.max(moved, Math.hypot(w.x - x, w.z - z)); if (up === 0) turned = Math.max(turned, Math.abs(Math.sin((w.yaw - yaw) / 2)) * 2); } }
    report[`tackled${wait}`] = { down: +down.toFixed(1), up: +up.toFixed(1), v0: +v0.toFixed(1), slid: +slid.toFixed(2), moved: +moved.toFixed(2), turned: +turned.toFixed(2) }; if (down < 3.5 || down > 4.6 || up < 1 || moved > 0.05 || slid > v0 * 0.3 + 0.1 || biggest > v0 * SIM_DT + 0.05 || turned > 0.05) /* (carried on by his run for 0.6 s: v0 x 0.3 m at most, less against a wall or a car; then he lies still, facing the way he fell) */ problems.push(`tackled: ${JSON.stringify(report[`tackled${wait}`])}`);
  }
  if (cars) { // debug driver: refused unless switched on; then drives a route through traffic
    const at = spots[2][1]!, s = await make(20); warm(s, at.x, at.z); const to = spots[1][1]!;
    const ev: string[] = []; s.on('missionAgent', (e) => ev.push(e.what)); if (s.startAgent({ id: 'd', role: 'driver', ghost: true, body: 'car', x: at.x, z: at.z, route: [to] }) !== -1) problems.push('debug driver started without the switch'); s.update(SIM_DT, at); if (ev[0] !== 'failed') problems.push('no failed event for a driver refused');
    s.enableDebugDriver(true); s.startAgent({ id: 'd', role: 'driver', ghost: true, body: 'car', x: at.x, z: at.z, vclass: 'taxi', route: [to] }); let t = 0;
    for (; t < 420; t += SIM_DT) { const w = s.agentStates[0]; if (!w || w.state === 'arrived') break; s.setExternalActors(actor({ x: w.x, z: w.z, vx: -Math.sin(w.yaw) * w.speed, vz: -Math.cos(w.yaw) * w.speed }, true)); s.update(SIM_DT, w); }
    report.driver = { arrivedAt: Math.round(t), state: s.agentStates[0]?.state }; if (s.agentStates[0]?.state !== 'arrived') problems.push(`debug driver never got there: ${JSON.stringify(report.driver)}`);
  }
  for (const mps of cars ? [9, 6] : []) { // hack o4: a rival cab races the player from 23rd & 7th to Herald Square; it's in the race; it loses to a player who doesn't dawdle and may beat one who does
    const at = spots[2][1]!, fin = { x: spots[1][1]!.x - 10, z: spots[1][1]!.z - 9 }, s = await make(20); warm(s, at.x, at.z); const way = [{ x: fin.x, z: at.z }, fin], r = { x: at.x, z: at.z, vx: 0, vz: 0 }; let leg = 0, pT = -1, rT = -1, far = 0;
    s.startAgent({ id: 'r', role: 'driver', body: 'car', x: at.x + 25, z: at.z, vclass: 'taxi', route: [fin], race: true });
    for (let k = 0; k < 420 / SIM_DT && rT < 0; k++) { const T = k * SIM_DT; r.vx = r.vz = 0;
      if (leg < 2 && T > 2) { const g = way[leg], d = Math.hypot(g.x - r.x, g.z - r.z); if (d < 3) leg++; else { r.vx = (g.x - r.x) / d * mps; r.vz = (g.z - r.z) / d * mps; r.x += r.vx * SIM_DT; r.z += r.vz * SIM_DT; } }
      if (pT < 0 && Math.hypot(r.x - fin.x, r.z - fin.z) < 20) pT = T; const p = pT < 0 ? r : { x: r.x + 14, z: r.z + 16, vx: 0, vz: 0 }; // (there: out of the car, on the corner)
      s.setExternalActors(actor(p, pT < 0)); s.setView(p.x, p.z, r.vx, r.vz || -1); s.update(SIM_DT, p); const w = s.agentStates.find((q) => q.id === 'r'); if (!w) break; bodies(s, w.agentId, `rival ${T.toFixed(1)} s`); if (pT < 0) far = Math.max(far, w.distance); if (w.state === 'arrived') rT = T; }
    (report.race ??= {})[`player at ${mps} m/s`] = { player: Math.round(pT), rival: Math.round(rT), furthestApart: Math.round(far) };
    if (rT < 0 || (mps === 9 && pT < 0) || (pT > 0 && rT > pT + 75)) problems.push(`rival cab: player there at ${pT.toFixed(0)} s, rival at ${rT.toFixed(0)}`);
  }
  if (cars) { report.bodies = dig; if (dig.worst > 0.3) problems.push(`mission car inside another car: ${JSON.stringify(dig)}`); }
  { // CPU: the agents section per agent per step
    report.cpu = {}; for (const [k, spec] of [['quarryFoot', { role: 'quarry', body: 'foot' }], ['quarryCar', { role: 'quarry', body: 'car' }], ['pursuerFoot', { role: 'pursuer', body: 'foot' }]] as const) {
      const at = spots[0][1]!, s = await make(20); warm(s, at.x, at.z); s.startAgent({ id: 'q', x: at.x + 30, z: at.z, ...spec } as AgentSpec); const r = new Runner(at.x, at.z); let mx = 0, tot = 0, n = 0;
      for (let i = 0; i < 40 / SIM_DT; i++) { const q = s.agentStates[0]; if (!q) break; if (spec.role === 'quarry' && q.distance > 12) r.step(SIM_DT, q, 6, 6); s.setExternalActors(actor(r)); s.startProfile(); s.update(SIM_DT, r); const ms = s.takeProfile().agents ?? 0; if (i > 300) { tot += ms; n++; mx = Math.max(mx, ms); } }
      report.cpu[k] = { msPerStep: +(tot / n).toFixed(4), worst: +mx.toFixed(2) }; if (tot / n > 0.05) problems.push(`${k} costs ${(tot / n).toFixed(3)} ms a step`); }
  }
  if (verbose) console.log(JSON.stringify(report, null, 1));
  return { report, problems };
}
if (process.argv[1]?.endsWith('agents.ts')) {
  const tb = fs.readFileSync(path.join(DATA, 'terrain.bin')); setTerrainData(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength) as ArrayBuffer);
  const i = process.argv.indexOf('--seed'), r = await runAgentsTest(i > 0 ? +process.argv[i + 1] : 1974, true);
  for (const p of r.problems) console.log(' -', p); console.log(r.problems.length ? 'FAIL' : 'PASS');
}
