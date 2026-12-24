/**
 * Escape times by heat level (oversight 2026-12-03: wanted-level and chase feel vs GTA V / RDR2), on foot, headless.
 *
 * World: a Manhattan grid of brick blocks (avenues every 250 m, streets every 80 m) that blocks line of sight, over
 * gameplay's three default precincts. The police are gameplay's own (reports, dispatch by tier, sight, search,
 * decay); the bench stands in for the sim and walks/drives each unit along the streets toward the target gameplay
 * gives it, at gameplay's pace (`externalMovement`). The player flees along the grid: runs while a unit sees him (5 m/s sprint on the game's stamina,
 * then a 3.2 m/s jog), walks (1.4 m/s) otherwise, and at each corner turns away from the nearest units. Skilled: he knows where every
 * unit is (an upper bound). Naive (a real player): he only knows the units he can see from the corner (60 m, clear line).
 * Strategies once the police have lost sight: run (keep moving), alley (step into the nearest alley mouth and wait in
 * the shadow: half sight), hide (duck into the nearest doorway: a bar, a lobby;
 * indoors), subway (walk to the next corner and down the stairs), change (change clothes on the spot, then walk on).
 * Escape = the report is gone (phase 'none'). Caught = an arrest (a stop he bolts from is not). Cap 900 s.
 *   npx tsx tools/gameplay/escapeBench.ts → docs/gameplay_escape_report.json (the table); the test suite runs a slice.
 */
import { Gameplay } from '../../src/gameplay/index';
import { match } from '../../src/gameplay/police/description';

const AVE0 = -1500, AVE = 250, ST0 = -2000, ST = 80, NA = 9, NS = 31, HALF_STREET = 9, HALF_AVE = 12;
export const LEVELS = [1, 2, 3, 4, 5];
export const HEAT: Record<number, number> = { 1: 1.0, 2: 2.3, 3: 3.3, 4: 4.3, 5: 5.2 };
/** target bands (s) per level: GTA V's stars and RDR2's bounty lose-times, stretched for 1974 (no helicopter, slower radio) */
export const BAND: Record<number, [number, number]> = { 1: [30, 75], 2: [60, 150], 3: [100, 240], 4: [160, 360], 5: [240, 540] };
export const STARTS: [number, number][] = [[-1000, -800], [-250, -1360], [-750, -160]];
export const STRATS = ['run', 'alley', 'hide', 'subway', 'change'] as const;
export type Strategy = typeof STRATS[number];
/** a tactic should beat running, but not trivialise the level: 45-95% of the run median at the same level */
export const TACTIC_BAND: [number, number] = [0.45, 0.95];
export const CAP = 900, DT = 0.25;

const aveX = (i: number) => AVE0 + i * AVE, stZ = (j: number) => ST0 + j * ST;
const snapAve = (x: number) => aveX(Math.max(0, Math.min(NA - 1, Math.round((x - AVE0) / AVE))));
const snapSt = (z: number) => stZ(Math.max(0, Math.min(NS - 1, Math.round((z - ST0) / ST))));
function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** One step along the grid toward (tx, tz): along the line it's on, turning at the corner nearest the target. */
function gridStep(p: { x: number; z: number }, tx: number, tz: number, step: number) {
  const onAve = Math.abs(p.x - snapAve(p.x)) < 0.5, onSt = Math.abs(p.z - snapSt(p.z)) < 0.5;
  if (!onAve && !onSt) { // off the grid: get to the nearest line
    const ax = snapAve(p.x), sz = snapSt(p.z);
    if (Math.abs(ax - p.x) < Math.abs(sz - p.z)) p.x += Math.sign(ax - p.x) * Math.min(step, Math.abs(ax - p.x)); else p.z += Math.sign(sz - p.z) * Math.min(step, Math.abs(sz - p.z));
    return;
  }
  const gz = snapSt(tz), gx = snapAve(tx);
  if (onAve && Math.abs(p.z - gz) > 0.5) { p.x = snapAve(p.x); p.z += Math.sign(gz - p.z) * Math.min(step, Math.abs(gz - p.z)); return; }
  if (onSt && Math.abs(p.x - tx) > 0.5) { p.z = snapSt(p.z); const goal = Math.abs(p.z - gz) < 0.5 ? tx : gx; p.x += Math.sign(goal - p.x) * Math.min(step, Math.abs(goal - p.x)); return; }
  if (onAve) { p.z += Math.sign(tz - p.z) * Math.min(step, Math.abs(tz - p.z)); }
}

function visibleFrom(g: Gameplay, x: number, z: number, ux: number, uz: number) {
  const dx = ux - x, dz = uz - z, d = Math.hypot(dx, dz); if (d > 60) return false; if (d < 1) return true;
  return !g.world.ray([x, 1.6, z], [dx / d, 0, dz / d], d - 0.5);
}
export function escapeRun(level: number, start: [number, number], strat: Strategy, seed: number, naive = false) {
  const rnd = mulberry(seed);
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } });
  for (let i = 0; i < NA - 1; i++) for (let j = 0; j < NS - 1; j++) {
    const x0 = aveX(i) + HALF_AVE, x1 = aveX(i + 1) - HALF_AVE, z0 = stZ(j) + HALF_STREET, z1 = stZ(j + 1) - HALF_STREET;
    g.world.add({ id: `blk${i}.${j}`, c: [(x0 + x1) / 2, 10, (z0 + z1) / 2], h: [(x1 - x0) / 2, 10, (z1 - z0) / 2], yaw: 0, material: 'brick' });
  }
  const pos: [number, number, number] = [snapAve(start[0]), 0, snapSt(start[1])];
  g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [pos[0], 1.5, pos[2]], dir: [0, 0, -1] }) });
  g.policeSys.externalMovement = true;
  let cuffed = false; g.on('arrested', () => { cuffed = true; });
  // the beat cop who sees it: 25 m up the avenue, facing the player
  const cop = g.registerPolice('foot', g.policeSys.precinctAt(pos[0], pos[2]).id, pos[0], pos[2] - 25, { corrupt: 0 });
  cop.yaw = Math.atan2(0, 25) ; cop.yaw = Math.PI; // facing +z (toward the player)
  g.crime('assault', { visible: true, noise: 10 });
  let t = 0; for (; t < 10 && !g.policeSys.reports.some((r) => r.perp === 'player'); t += DT) g.update(DT);
  const rep = g.policeSys.reports.find((r) => r.perp === 'player');
  if (!rep) return { level, strat, start, result: 'noReport' as const, t: 0 };
  rep.heat = HEAT[level];
  // the walk: player and units on the grid
  const me = { x: pos[0], z: pos[2] }; let heading: [number, number] = [0, 1], hidden = false, inAlley = false, changed = false, lostAt = -1, caught = false;
  const kinds = new Set<string>(); let peak = 0;
  for (t = 0; t < CAP; t += DT) {
    // units along the streets
    for (const u of g.policeSys.units.values()) {
      if (!u.target || !u.pace) { u.speed = 0; continue; }
      const p = { x: u.x, z: u.z }; gridStep(p, u.target[0], u.target[1], u.pace * DT);
      const dx = p.x - u.x, dz = p.z - u.z; u.speed = Math.hypot(dx, dz) / DT; if (u.speed > 0.01) u.yaw = Math.atan2(-dx, -dz); u.x = p.x; u.z = p.z;
    }
    for (const u of g.policeSys.units.values()) kinds.add(u.kind);
    peak = Math.max(peak, [...g.policeSys.units.values()].filter((u) => u.state !== 'leave' && u.state !== 'post').length);
    // the cuffs are caught (an arrest clears the report, so check before 'none'); a stop he bolts from is not
    if (cuffed) { caught = true; break; }
    const ph = g.policeSys.phase('player');
    if (ph === 'none') break;
    // eyes on him right now (a hidden player stays put until a unit actually sees him; units can't see indoors/underground)
    const eyes = !hidden && [...g.policeSys.units.values()].some((u) => u.state !== 'down' && u.state !== 'leave' && g.policeSys.canSee(u, [me.x, 1.2, me.z], g.policeSys.sightFor(u, { inVehicle: false, alley: inAlley })));
    const seen = eyes || (!hidden && ph === 'pursuit');
    if (!seen && lostAt < 0) lostAt = t;
    if (seen && inAlley) { inAlley = false; g.setContext({ alley: false }); }
    if (!seen && lostAt >= 0 && strat === 'alley' && !inAlley) { inAlley = true; g.setContext({ alley: true }); }
    if (seen) { lostAt = -1; if (hidden) { hidden = false; g.setContext({ indoors: false, subway: false }); } }
    const atNode = Math.abs(me.x - snapAve(me.x)) < 0.5 && Math.abs(me.z - snapSt(me.z)) < 0.5;
    // a doorway (a bar, a lobby) is on every block; the subway stairs are at the corners
    if (!seen && lostAt >= 0 && !hidden && (strat === 'hide' || (strat === 'subway' && atNode))) { hidden = true; g.setContext(strat === 'hide' ? { indoors: true } : { subway: true }); }
    if (!seen && lostAt >= 0 && strat === 'change' && !changed) { changed = true; g.inv.ensure('char.teddy_arce').outfits.add('outfit.leisure_blue'); g.changeOutfit('outfit.leisure_blue', true); if (process.env.TRACE) { const rr = g.policeSys.reports.find((x) => x.perp === 'player'); console.log('change match', rr && match(rr.description, g.appearance())); } }
    if (!hidden && !inAlley) {
      if (atNode) {
        // turn away from the nearest unit; prefer a turn (breaks sight) over straight on, never straight back into them
        // skilled: knows where every unit is; naive: only the ones he can see from the corner (60 m, clear line)
        const units = [...g.policeSys.units.values()].filter((u) => u.state !== 'down' && (!naive || visibleFrom(g, me.x, me.z, u.x, u.z)));
        const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        let best = heading, bs = -Infinity;
        for (const d of dirs) {
          const nx = me.x + d[0] * (d[0] ? AVE : 0), nz = me.z + d[1] * (d[1] ? ST : 0);
          if (nx < aveX(0) || nx > aveX(NA - 1) || nz < stZ(0) || nz > stZ(NS - 1)) continue;
          const near = units.length ? Math.min(...units.map((u) => Math.abs(u.x - nx) + Math.abs(u.z - nz))) : 999;
          const turn = d[0] !== heading[0] || d[1] !== heading[1] ? 25 : 0;
          const s = near + turn + rnd() * 10;
          if (s > bs) { bs = s; best = d; }
        }
        heading = best;
      }
      // the game's own stamina (MOVEMENT.md): a sprint while he has the wind, then a 3.2 m/s jog
      const sprint = seen && g.canSprint(), speed = seen ? (sprint ? 5 : 3.2) : 1.4;
      me.x += heading[0] * speed * DT; me.z += heading[1] * speed * DT;
      // stay on the line
      if (heading[0]) me.z = snapSt(me.z); else me.x = snapAve(me.x);
      // pass a node: snap so the next tick sees it
      const nx = snapAve(me.x), nz = snapSt(me.z);
      if (heading[0] && Math.abs(me.x - nx) < speed * DT) me.x = nx;
      if (heading[1] && Math.abs(me.z - nz) < speed * DT) me.z = nz;
    }
    pos[0] = me.x; pos[2] = me.z;
    if (process.env.TRACE?.startsWith(`${level},${strat}`) && Math.abs(t % 10) < DT / 2) { const r = g.policeSys.reports.find((x) => x.perp === 'player'); console.log(t, (g as any).time?.toFixed?.(0), g.policeSys.time.toFixed(0), r?.id, g.policeSys.reports.length, ph, r?.heat.toFixed(2), r?.sinceSighting.toFixed(0), hidden, me.x.toFixed(0), me.z.toFixed(0), seen, [...g.policeSys.units.values()].map((u) => u.kind[0] + ':' + u.state).join(' ')); }
    { const chased = !hidden && !inAlley && g.policeSys.phase('player') === 'pursuit', sp = chased && g.canSprint(); g.setContext({ speed: hidden || inAlley ? 0 : chased ? (sp ? 5 : 3.2) : 1.4, sprinting: sp }); }
    g.update(DT);
  }
  return { level, strat, start, result: caught ? 'caught' as const : t >= CAP ? 'cap' as const : 'escaped' as const, naive, t: +t.toFixed(1), kinds: [...kinds].sort(), peakUnits: peak };
}

