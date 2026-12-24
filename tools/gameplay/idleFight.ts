/** How long does a player live who does nothing in the fights of the story? Game seconds from the first man in sight to the end, headless.
 *  npx tsx tools/gameplay/idleFight.ts */
import { rig } from '../../src/gameplay/tests/harness';
const F: [string, string, string, string, number][] = [
  ['M17 o2b', 'char.delphine_moore', 'melee', 'npc.lonnie_crew', 2], ['M18 o6', 'char.teddy_arce', 'firefight', 'npc.carrier_muscle', 4], ['M14 o4b', 'char.teddy_arce', 'firefight', 'npc.stickup_man', 3],
  ['M15 o6b', 'char.teddy_arce', 'defend', 'npc.brownout_looter', 4], ['M21 o9 guard', 'char.teddy_arce', 'firefight', 'npc.night_watchman', 3], ['M13 o6b', 'char.delphine_moore', 'takedown', 'npc.plainclothes', 1]];
for (const dt of [1 / 60, 0.1]) for (const [name, lead, mode, arch, n] of F) {
  const out: string[] = [];
  for (let k = 0; k < 6; k++) {
    const r = rig(lead, { armed: false }), st = () => r.g.healthSys.state('player')!; r.step(0.5 + k * 0.3, dt);
    r.g.beginCombatObjective({ id: 'o', mode, targets: [{ archetype: arch, count: n }] } as never, [3, 0, 0]); let t = 0, first = -1, half = -1;
    const max = st().maxHp; while (t < 90 && !r.events.some((e) => e.type === 'wasted')) { r.step(dt, dt); t += dt; const h = st().hp; if (first < 0 && h < max) first = t; if (half < 0 && h < max / 2) half = t; }
    out.push(`${first.toFixed(1)}/${half.toFixed(1)}/${t.toFixed(1)}`);
  }
  console.log(`dt ${dt.toFixed(3)} ${name.padEnd(13)} first hit / half / down (s): ${out.join('  ')}`);
}
