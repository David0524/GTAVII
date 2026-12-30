/**
 * The fights of the story as they are written (content/missions), headless: the lead who plays that step, his health, the weapon the step gives him,
 * and the men it sends, begun by the game's own beginCombatObjective at the level its mission number has. Each fight N times with other dice:
 *   stands     does nothing: how long he lasts (median, s)
 *   plain      an ordinary player: after two seconds turns to the nearest, strikes twice a second, or aims and fires when he has a gun
 *   guarded    as plain with fists or a hand weapon, but holds his guard up and strikes only when one of them has just swung
 *   late       plain, and he raises his guard when he sees a swing coming: 0.3 s after it began, at six swings of ten, for 0.6 s (fists and hand weapons)
 * Open floor, no cover, nobody helps him (no crew, no marchers): what the step has besides that is not in it.
 * The items are the game's own (content/items, through adaptNarrative). GUN says what he carries:
 *   story (default)  what the lead has in the mission's saved state (docs/mission_play_c/saves), plus what the step hands him
 *   loaded           the same, with every gun he carries or is handed full and 50 rounds in his pocket
 *   GUN=loaded node --import tsx tools/gameplay/missionFights.ts [mission number]...
 */
import fs from 'node:fs';
import { Gameplay } from '../../src/gameplay/index';
import { StandInSim } from '../../src/gameplay/testing/StandInSim';
import { Rng } from '../../src/gameplay/core/rng';
import { adaptNarrative } from '../../src/gameplay/data/narrativeAdapter';
const J = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8')), I = (n: string) => J(`content/items/${n}.json`), GUN = process.env.GUN ?? 'story';
const content = adaptNarrative({ ammo: I('ammo'), consumables: I('consumables'), keys: I('keys'), evidence: I('evidence'), weapons: I('weapons'), quest: I('quest'), shops: J('content/shops.json'), vendors: J('content/vendors.json'), luxury: J('content/luxury.json'), precincts: J('content/police/precincts.json') } as never, () => undefined);
{ const arch: Record<string, unknown> = {}; for (const f of fs.readdirSync('content/npc_archetypes')) if (f.endsWith('.json')) { const d = J(`content/npc_archetypes/${f}`); if (d?.id && d.combat) arch[d.id] = d.combat; } (content as unknown as { archetypes: unknown }).archetypes = arch; }
const saved = (m: number) => { const p = `docs/mission_play_c/saves/save_m${m}.t74save.json`; return fs.existsSync(p) ? J(p).data.sections.gameplay.data.inventory : null; };
/** the game with its own items, the stand-in street, and the lead as his save has him */
function rig(lead: string, m: number, hands: string[]) {
  const g = new Gameplay({ quality: 'high', content: content as never }) as any, sim = new StandInSim(new Rng(99)), pos = [0, 0, 0] as [number, number, number], dir = [0, 0, -1] as [number, number, number];
  g.bindPlayer({ id: 'player', lead, position: () => pos, aim: () => ({ origin: [pos[0], pos[1] + 1.55, pos[2]], dir }) }); g.bindSim(sim);
  const inv = saved(m)?.[lead]; for (const it of inv?.items ?? []) if (g.reg.items.has(it.id)) g.inv.give(lead, it.id, it.qty); const l = g.inv.ensure(lead);
  for (const [w, n] of Object.entries(inv?.loaded ?? {})) l.loaded.set(w, n);
  if (GUN === 'loaded') { for (const id of hands) { const r = g.resolveItemId(id); if (r) g.inv.give(lead, r, 1); } for (const w of [...l.loaded.keys()]) { const d = g.reg.weapon(w); if (d.class === 'melee') continue; l.loaded.set(w, d.magazine ?? 6); if (d.ammo) g.inv.give(lead, d.ammo, 50); } }
  const step = (secs: number, dt = 1 / 30) => { for (let t = 0; t < secs - 1e-9; t += dt) { sim.update(dt); g.update(dt); } };
  return { g, pos, dir, step };
}
const CAD = Number(process.env.CAD ?? 0.5), WEAPON = process.env.FOES, WAVES = process.env.WAVES; // seconds between his blows; the foes' weapon and waves instead of the content's
const only = process.argv.slice(2).map(Number), N = Number(process.env.N ?? 24), CAP = 120, DT = 1 / 30, med = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1].toFixed(0) : '-');
const warn = console.warn; console.warn = () => undefined; type Obj = { id: string; type: string; mode?: string; character?: string; weapons?: string[]; targets?: { count?: number; archetype?: string; character?: string }[]; durationSec?: number; protect?: string };
for (const f of fs.readdirSync('content/missions').sort()) { const m = JSON.parse(fs.readFileSync(`content/missions/${f}`, 'utf8')) as { number: number; playAs: string; objectives: Obj[] }; if (only.length && !only.includes(m.number)) continue; let lead = m.playAs;
  for (const o of m.objectives) { if (o.type === 'switch_to' && o.character) lead = o.character; if (o.type !== 'combat') continue; const level = (o as { level?: string }).level ?? process.env.LEVEL ?? (m.number <= 9 ? 'easy' : m.number >= 24 ? 'hard' : 'normal'), cells: string[] = []; let arms = '';
    for (const style of ['stands', 'plain', 'late', 'guarded'] as const) { let won = 0; const tw: number[] = [], tl: number[] = [];
      for (let n = 0; n < N; n++) { const r = rig(lead, m.number, o.weapons ?? []), g = r.g; for (let i = 0; i < n * 7 + 1; i++) g.rng.next(); let down = false; g.on('wasted', () => { down = true; });
        g.beginCombatObjective({ ...o, ...(WEAPON ? { enemyWeapons: [WEAPON] } : {}), ...(WAVES ? { waves: WAVES.split(",").map(Number) } : {}), protect: undefined, level }, [0, 0, 0]); const gun = () => g.reg.weapon(g.pc.weapon).class !== 'melee'; { const ld = g.inv.ensure(lead).loaded.get(g.pc.weapon), am = g.reg.weapon(g.pc.weapon).ammo; arms = String(g.pc.weapon).replace('weapon.', '') + (gun() ? ` (${ld} in it, ${am ? g.inv.count(lead, am) : 0} more)` : ''); } let t = 0, next = 2, upAt = 1e9, seen = false;
        for (; t < CAP && !down && !g.combatObjectiveState()?.done; t += DT) { const foe = [...g.ai.agents.values()].filter((a: any) => a.alive && !a.knockedOut && !['surrender', 'flee', 'down'].includes(a.state)).sort((a: any, b: any) => Math.hypot(a.pos[0] - r.pos[0], a.pos[2] - r.pos[2]) - Math.hypot(b.pos[0] - r.pos[0], b.pos[2] - r.pos[2]))[0] as any;
          if (foe && style !== 'stands') { const dx = foe.pos[0] - r.pos[0], dy = foe.pos[1] + 1.2 - 1.55, dz = foe.pos[2] - r.pos[2], L = Math.hypot(dx, dy, dz) || 1, near = Math.hypot(dx, dz) < 2; r.dir[0] = dx / L; r.dir[1] = dy / L; r.dir[2] = dz / L;
            /* a man with the drop on him does not come: he walks up, as the player has to */ if (foe.gun && !gun() && !near) { r.pos[0] += dx / L * 2.2 * DT; r.pos[2] += dz / L * 2.2 * DT; }
            if (style === 'late' && !gun()) { const up = [...g.ai.agents.values()].some((a: any) => { const f = g.melee.fighters.get(a.id); return a.alive && f?.state === 'windup' && Math.hypot(a.pos[0] - r.pos[0], a.pos[2] - r.pos[2]) < 2.6; });
              if (up && !seen) { seen = true; if (g.rng.next() < 0.6) upAt = t + 0.3; } if (!up) seen = false; const on = t >= upAt && t < upAt + 0.6; g.block(on); if (on) { next = Math.max(next, upAt + 0.7); } }
            if (t >= next) { if (gun()) { g.setAiming(true); g.setFiring(true); const ld = g.inv.ensure(lead).loaded.get(g.pc.weapon); if (ld === 0) g.reload(); next = t + 0.45; } else if (style === 'plain' || style === 'late') { if (near) g.meleeAttack('light'); next = t + CAD; } else { const open = [...g.ai.agents.values()].some((a: any) => ['recover', 'stagger'].includes(g.melee.fighters.get(a.id)?.state)); g.block(!open); if (open && near) { g.meleeAttack('light'); next = t + CAD; } } } }
          r.step(DT, DT); }
        if (!down && g.combatObjectiveState()?.done) { won++; tw.push(t); } else tl.push(t); }
      cells.push(style === 'stands' ? `stands: lasts ${med(tl)} s${won ? ` (${won} of ${N} over by themselves)` : ''}` : `${style}: ${Math.round(100 * won / N)}% won${tw.length ? ` in ${med(tw)} s` : ''}${tl.length ? `, lost in ${med(tl)} s` : ''}`); }
    console.log(`M${m.number} ${o.id} [${o.mode}, ${level}] ${lead.slice(5)} with ${arms} against ${(o.targets ?? []).map((t) => `${t.count ?? 1} ${(t.archetype ?? t.character ?? '').split('.')[1]}`).join(' + ')}${o.durationSec ? `, ${o.durationSec} s` : ''}: ${cells.join('; ')}`); } }
console.warn = warn; process.exit(0);
