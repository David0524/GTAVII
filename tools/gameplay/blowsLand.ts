/**
 * What becomes of the player's blows, in the whole of gameplay and at several frame rates (missions 3, 25 Dec: three of four at arm's length met nobody).
 * He faces the nearest man and strikes every `--every` seconds when that man is within 2 m; the bodies keep apart as in the game (`--apart`, m between chests).
 *   npx tsx tools/gameplay/blowsLand.ts [--men 1,3] [--fps 10,30,60] [--every 0.5] [--apart 0.9]
 */
import { Gameplay } from '../../src/gameplay/index'; import { StandInSim } from '../../src/gameplay/testing/StandInSim'; import { Rng } from '../../src/gameplay/core/rng';
export interface Blows { pressed: number; refused: number; hit: number; blocked: number; whiff: Record<string, number>; broken: number }
export function blows(men: number, fps: number, o: { every?: number; apart?: number; seconds?: number; seed?: number; aimOff?: number } = {}): Blows {
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null }, seed: o.seed ?? 5 } as never) as any, sim = new StandInSim(new Rng(99)), pos = [0, 0, 0] as [number, number, number], dir = [0, 0, -1] as [number, number, number], dt = 1 / fps, r: Blows = { pressed: 0, refused: 0, hit: 0, blocked: 0, whiff: {}, broken: 0 };
  g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [pos[0], 1.55, pos[2]], dir }) }); g.bindSim(sim);
  const step = { yaw: 0, left: 0, v: 0 }; g.on('notice', (e: any) => { if (e.kind === 'lunge') Object.assign(step, { yaw: e.yaw, left: 0.2, v: e.distance / 0.2 }); });
  g.melee.on('hit', (e: any) => { if (e.attacker === 'player') { r.hit++; if (e.blocked) r.blocked++; } }); g.melee.on('parried', (e: any) => { if (e.attacker === 'player') r.blocked++; }); g.melee.on('whiff', (e: any) => { if (e.id === 'player') r.whiff[e.why] = (r.whiff[e.why] ?? 0) + 1; }); g.melee.on('broken', (e: any) => { if (e.id === 'player') r.broken++; });
  g.beginCombatObjective({ id: 'x', type: 'combat', mode: 'defeat', enemyWeapons: ['weapon.fists'], targets: [{ count: men, archetype: 'npc.street_tough' }], level: 'normal' }, [0, 0, 0]); let next = 1;
  for (let t = 0; t < (o.seconds ?? 60); t += dt) {
    const h = g.healthSys.state('player'); h.hp = h.maxHp; for (const a of g.ai.agents.values()) { const q = g.healthSys.state(a.id); if (q) q.hp = Math.max(q.hp, 60); }
    const foe = [...g.ai.agents.values()].filter((a: any) => a.alive).sort((a: any, b: any) => Math.hypot(a.pos[0] - pos[0], a.pos[2] - pos[2]) - Math.hypot(b.pos[0] - pos[0], b.pos[2] - pos[2]))[0]; if (!foe) break;
    const dx = foe.pos[0] - pos[0], dz = foe.pos[2] - pos[2], d = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz) + (o.aimOff ?? 0); dir[0] = Math.sin(a); dir[2] = Math.cos(a);
    if (step.left > 0) { const k = Math.min(dt, step.left); step.left -= dt; pos[0] += -Math.sin(step.yaw) * step.v * k; pos[2] += -Math.cos(step.yaw) * step.v * k; }
    for (const q of g.ai.agents.values()) { const ex = pos[0] - q.pos[0], ez = pos[2] - q.pos[2], L = Math.hypot(ex, ez) || 1, need = (o.apart ?? 0.9) - L; if (need > 0) { pos[0] += (ex / L) * need; pos[2] += (ez / L) * need; } }
    if (t >= next && d < 2) { r.pressed++; if (!g.meleeAttack('light')) r.refused++; next = t + (o.every ?? 0.5); }
    sim.update(dt); g.update(dt);
  }
  return r;
}
if (process.argv[1]?.endsWith('blowsLand.ts')) {
  const arg = (k: string, d: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; }, w = console.warn; console.warn = () => undefined;
  for (const men of arg('men', '1,3').split(',').map(Number)) for (const fps of arg('fps', '10,30,60').split(',').map(Number)) { const T: Blows = { pressed: 0, refused: 0, hit: 0, blocked: 0, whiff: {}, broken: 0 }; for (let s = 0; s < 6; s++) { const r = blows(men, fps, { every: +arg('every', '0.5'), apart: +arg('apart', '0.9'), seed: 5 + s }); for (const k of ['pressed', 'refused', 'hit', 'blocked', 'broken'] as const) T[k] += r[k]; for (const [k, n] of Object.entries(r.whiff)) T.whiff[k] = (T.whiff[k] ?? 0) + n; }
    console.log(`${men} men, ${String(fps).padStart(2)} fps: ${T.pressed} pressed, ${T.refused} refused (busy), ${T.hit} met him (${T.blocked} on his guard), ${T.broken} broken off by a blow, missed ${JSON.stringify(T.whiff)}`); }
  console.warn = w; process.exit(0);
}
