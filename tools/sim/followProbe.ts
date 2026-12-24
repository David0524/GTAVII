// Escort / foot-pursuit regression (oversight, 16 Dec): a recorded walker's route replayed as the player; a companion
// (follow) and a foot cop (pursue) behind. Reports max lateral wobble (deviation from the 1 s chord while moving),
// about-turns, and the gap. Usage: SEED=7 npx tsx tools/sim/followProbe.ts  (SRC=<checkout> to compare another build)
import fs from 'node:fs';
const ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, ''), SRC = process.env.SRC ?? ROOT, DATA = ROOT + '/public/data';
const { Simulation } = await import(SRC + '/src/sim/index.ts');
const { setTerrainData } = await import(SRC + '/src/shared/terrain.ts');
{ const tb = fs.readFileSync(DATA + '/terrain.bin'); setTerrainData(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.byteLength)); }
const fetchBinary = async (p: string) => { const b = fs.readFileSync(DATA + '/' + p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const SEED = +(process.env.SEED ?? 7), DT = 1 / 30, T = 150;
const foci = [{ x: -380, z: -915 }, { x: 0, z: -40 }, { x: -605, z: -1548 }];
// 1) record a walker's route (turns corners, crosses streets) as the player's track
const rec = new Simulation({ seed: SEED, maxVehicles: 60, maxPeds: 150, fetchBinary }); await rec.load(); rec.setClock(14 * 60);
const f = foci[SEED % 3];
for (let k = 0; k < 90; k++) rec.update(DT, f);
const net = rec.network;
const lead: any = rec.debugAgents().peds.find((p: any) => p.state === 'walk' && !p.goal && net.g.walkEdges[p.edge].kind === 0 && Math.hypot(p.x - f.x, p.z - f.z) < 60);
const track: [number, number][] = [];
if (process.env.TRACK === 'mid') {
  // scripted: 12 m along a sidewalk, straight over the street mid-block, 40 m on along the far one (all at 1.4 m/s)
  const { sampleAt } = await import(SRC + '/src/sim/geom.ts');
  const g = net.g; let best = -1, bd = Infinity;
  g.walkEdges.forEach((E: any, e: number) => { if (E.kind !== 0 || E.opposite < 0 || net.walkLen[e] < 80 || net.walkLen[E.opposite] < 80) return; const o = [0, 0, 0, 0]; sampleAt(E.pts, net.walkCum[e], 20, o); const d = Math.hypot(o[0] - f.x, o[1] - f.z); if (d < bd) { bd = d; best = e; } });
  const E = g.walkEdges[best], O = g.walkEdges[E.opposite], o = [0, 0, 0, 0], step = 1.4 * DT;
  const at = (pts: any, cum: any, s: number) => { sampleAt(pts, cum, s, o); return [o[0], o[1]] as [number, number]; };
  for (let s = 15; s < 27; s += step) track.push(at(E.pts, net.walkCum[best], s));
  const a = track[track.length - 1]; const { projectOnPoly } = await import(SRC + '/src/sim/geom.ts'); const pr = projectOnPoly(O.pts, a[0], a[1]); const b = at(O.pts, net.walkCum[E.opposite], pr.s);
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); for (let i = 1; i <= n; i++) track.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  const dirO = pr.s + 40 < net.walkLen[E.opposite] ? 1 : -1; for (let s = 0; s < 40; s += step) track.push(at(O.pts, net.walkCum[E.opposite], pr.s + dirO * s));
  for (let k = 0; k < 10 / DT; k++) track.push(track[track.length - 1]);
} else for (let k = 0; k < T / DT; k++) { rec.update(DT, f); const q: any = rec.debugAgents().peds.find((p: any) => p.id === lead.id); if (!q) break; track.push([q.x, q.z]); }
// 2) replay as the player; a companion (follow) and a foot cop (pursue) behind
async function run(mode: 'escort' | 'pursuit') {
  const sim = new Simulation({ seed: SEED, maxVehicles: 60, maxPeds: 150, fetchBinary }); await sim.load(); sim.setClock(14 * 60);
  for (let k = 0; k < 90; k++) sim.update(DT, f);
  const [x0, z0] = track[0];
  const pl = (k: number) => { const i = Math.min(k, track.length - 1), j = Math.max(0, i - 1); return { id: 'player', x: track[i][0], z: track[i][1], vx: (track[i][0] - track[j][0]) / DT, vz: (track[i][1] - track[j][1]) / DT, radius: 0.4, kind: 'player' as const }; };
  sim.setExternalActors([pl(0)]); sim.update(DT, f);
  let pid = -1, copId = -1;
  if (mode === 'escort') pid = sim.handOff({ id: 'comp', cast: 'npc.commuter', x: x0 - 4, z: z0, yaw: 0, after: 'companion' });
  else { copId = sim.spawnPolice({ kind: 'foot', x: x0 - 8, z: z0 }); sim.setPoliceGoal(copId, { kind: 'pursue', target: 'player' }); }
  const pos: [number, number, number][] = []; let maxGap = 0, gaps = 0, gn = 0, xing = 0, nearMiss = 0;
  sim.on('jaywalk', (e: any) => { if (e.follow) xing++; });
  for (let k = 1; k < track.length; k++) {
    sim.setExternalActors([pl(k)]); sim.update(DT, { x: track[k][0], z: track[k][1] });
    let q: any;
    if (mode === 'escort') q = sim.debugAgents().peds.find((p: any) => p.id === pid);
    else { const c: any = sim.police.find((c: any) => c.id === copId); q = c && sim.debugAgents().peds.find((p: any) => p.id === c.agentId); }
    if (!q) { pos.push([NaN, NaN, 0]); continue; }
    const g = Math.hypot(q.x - track[k][0], q.z - track[k][1]); if (k > 300) { maxGap = Math.max(maxGap, g); gaps += g; gn++; }
    if (process.env.ST && mode === process.env.ST && k * DT > +(process.env.T0 ?? 47) && k * DT < +(process.env.T1 ?? 52) && k % (+(process.env.EV ?? 5)) === 0) console.error((k * DT).toFixed(1), q.state, 'e' + q.edge + 'k' + net.g.walkEdges[q.edge].kind, 's' + q.s.toFixed(2), 'd' + q.dir, 'v' + q.v.toFixed(2), 'path' + q.path.join(','), 'xn' + q.crossNext, 'gap' + g.toFixed(1), 'rt' + (q.goal?.replanT ?? -1).toFixed?.(2));
    pos.push([q.x, q.z, g]);
    if (q.onRoad) for (const v of sim.debugAgents().vehicles) if (v.v > 1 && Math.hypot(v.x - q.x, v.z - q.z) < 2.2) { nearMiss++; break; }
  }
  // wobble: deviation from the chord over +-0.5 s while moving; reversals: heading flips > 120 deg within 1 s while moving
  let wob = 0, rev = 0, wobAt = '';
  for (let i = 15; i < pos.length - 15; i++) {
    const a = pos[i - 15], b = pos[i + 15], p = pos[i]; if (!(a[0] === a[0] && b[0] === b[0] && p[0] === p[0])) continue;
    const cx = b[0] - a[0], cz = b[1] - a[1], cl = Math.hypot(cx, cz); if (cl < 0.6) continue; // (standing or shuffling: not a wobble)
    const d = Math.abs((p[0] - a[0]) * cz - (p[1] - a[1]) * cx) / cl;
    if (d > wob) { wob = d; wobAt = `t${(i * DT).toFixed(1)} (${p[0].toFixed(1)},${p[1].toFixed(1)})`; }
  }
  for (let i = 30; i < pos.length; i += 5) {
    const a = pos[i - 30], m = pos[i - 15], b = pos[i]; if (!(a[0] === a[0] && b[0] === b[0] && m[0] === m[0])) continue;
    const v1x = m[0] - a[0], v1z = m[1] - a[1], v2x = b[0] - m[0], v2z = b[1] - m[1], l1 = Math.hypot(v1x, v1z), l2 = Math.hypot(v2x, v2z);
    if (l1 > 0.25 && l2 > 0.25 && (v1x * v2x + v1z * v2z) / (l1 * l2) < -0.5) { rev++; if (process.env.TRACE && rev <= 12) console.error(mode, 't' + (i * DT).toFixed(1), 'gap', b[2].toFixed(1), 'at', b[0].toFixed(1), b[1].toFixed(1), 'pl', track[i + 1][0].toFixed(1), track[i + 1][1].toFixed(1), 'plv', Math.hypot(track[i + 1][0] - track[i - 14][0], track[i + 1][1] - track[i - 14][1]).toFixed(2)); }
  }
  return { mode, maxLateralWobble: +wob.toFixed(2), wobAt, reversals: rev, meanGap: +(gaps / Math.max(1, gn)).toFixed(1), maxGap: +maxGap.toFixed(1), lost: pos.filter((p) => !(p[0] === p[0])).length, midblockCrossings: xing, nearMissFrames: nearMiss };
}
let trev = 0; for (let i = 30; i < track.length; i += 5) { const a = track[i - 30], m = track[i - 15], b = track[i]; const v1x = m[0] - a[0], v1z = m[1] - a[1], v2x = b[0] - m[0], v2z = b[1] - m[1], l1 = Math.hypot(v1x, v1z), l2 = Math.hypot(v2x, v2z); if (l1 > 0.25 && l2 > 0.25 && (v1x * v2x + v1z * v2z) / (l1 * l2) < -0.5) trev++; }
console.log(JSON.stringify({ seed: SEED, playerReversals: trev, trackLen: track.length, path: +track.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - track[i - 1][0], p[1] - track[i - 1][1]) : 0), 0).toFixed(0), escort: await run('escort'), pursuit: await run('pursuit') }));
