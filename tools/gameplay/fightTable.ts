/**
 * How the story's fist fights go for a plain player, headless: at each level, against one, two and four men, begun the game's own way (they start
 * 4 to 5 m off, facing him, and come), forty times each with other dice.
 *   stands      does nothing: how long he lasts
 *   punches     turns to the nearest and taps the light blow, twice a second
 *   slow        the same, after three seconds of finding out what is happening, once a second
 *   blocks      holds the guard up, and lets it down for a blow each time one of them has just swung
 * Won: all of them down, given up or gone. The figures are medians in seconds; an open floor, no walls, so nobody is cornered.
 *   node --import tsx tools/gameplay/fightTable.ts [archetype]
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { rig } = await import(pathToFileURL(path.join(process.cwd(), 'src/gameplay/tests/harness.ts')).href);
const who = process.argv[2] ?? 'npc.prentiss_mover', N = 40, CAP = 90, DT = 1 / 30, med = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1].toFixed(0) : '-');
const STYLES = ['stands', 'slow', 'punches', 'blocks'] as const, warn = console.warn; console.warn = () => undefined;
console.log(`${who}, ${N} fights each\n| level | men | ${STYLES.map((s) => `${s}: won, time`).join(' | ')} |\n|---|---|${STYLES.map(() => '---').join('|')}|`);
for (const level of ['easy', 'normal', 'hard']) for (const men of [1, 2, 4]) { const cells: string[] = [];
  for (const style of STYLES) { let won = 0; const tw: number[] = [], tl: number[] = [];
    for (let n = 0; n < N; n++) {
      const r = rig('char.teddy_arce', { armed: false }), g = r.g; for (let i = 0; i < n * 7 + 1; i++) g.rng.next(); let down = false; g.on('wasted', () => { down = true; });
      g.beginCombatObjective({ id: 'x', mode: 'melee', targets: [{ archetype: who, count: men }], level }, [0, 0, 0]); const foes = () => [...g.ai.agents.values()].filter((a: any) => a.alive && !a.knockedOut && !['surrender', 'flee', 'down'].includes(a.state)) as any[];
      let t = 0, next = style === 'slow' ? 3 : 0.4; for (; t < CAP && !down && !g.combatObjectiveState()?.done; t += DT) {
        const f = foes().sort((a, b) => Math.hypot(a.pos[0] - r.pos[0], a.pos[2] - r.pos[2]) - Math.hypot(b.pos[0] - r.pos[0], b.pos[2] - r.pos[2]))[0]; if (f) { const dx = f.pos[0] - r.pos[0], dz = f.pos[2] - r.pos[2], L = Math.hypot(dx, dz) || 1; r.dir[0] = dx / L; r.dir[2] = dz / L;
          if (style !== 'stands' && t >= next && L < 2) { if (style === 'blocks') { const m = foes().some((a) => ['recover', 'stagger'].includes(g.melee.fighters.get(a.id)?.state)); g.block(!m); if (m) { g.meleeAttack('light'); next = t + 0.5; } } else { g.meleeAttack('light'); next = t + (style === 'slow' ? 1 : 0.5); } } else if (style === 'blocks' && t >= next) g.block(true); }
        r.step(DT, DT); }
      if (down) tl.push(t); else if (g.combatObjectiveState()?.done) { won++; tw.push(t); } else tl.push(t);
    }
    cells.push(style === 'stands' ? `lasts ${med(tl)} s` : `${Math.round(100 * won / N)}%, won in ${med(tw)} s, lost in ${med(tl)} s`); }
  console.log(`| ${level} | ${men} | ${cells.join(' | ')} |`); }
console.warn = warn; process.exit(0);
