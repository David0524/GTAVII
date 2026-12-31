/** Small moments on ordinary corners (src/sim/scenes.ts): each of the staged ones plays to its end at its hour, and narrative's rules hold.  npx tsx tools/sim/scenes.ts --seed 7 */
import fs from 'node:fs';
import path from 'node:path';
import { Simulation } from '../../src/sim/index';
import { STAGED } from '../../src/sim/scenes';

const ROOT = path.resolve(import.meta.dirname, '../..'), DT = 1 / 30;
const bytes = (p: string) => { const b = fs.readFileSync(path.join(ROOT, 'public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
export async function runScenesTest(seed = 1974): Promise<{ fail: string[]; report: Record<string, unknown> }> {
  const fail: string[] = [], report: Record<string, unknown> = {}, dir = path.join(ROOT, 'content/npc_archetypes');
  const archetypes = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const phones = (JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/furniture.json'), 'utf8')).items as [string, number, number, number][]).filter((f) => f[0] === 'payphone').map(([, x, z, yaw]) => ({ x, z, yaw: yaw + Math.PI }));
  const at = { x: -330, z: -860 }, spot = (s: { sidewalkSpot(x: number, z: number): { x: number; z: number } | null }, x: number, z: number) => s.sidewalkSpot(x, z) ?? { x, z };
  const make = async (hour: number, o: { weather?: 'rain' | 'clear'; quiet?: boolean; x?: number; z?: number } = {}) => {
    const s = new Simulation({ archetypes, simHz: 30, seed, maxVehicles: 60, maxPeds: 300, fetchBinary: async (p: string) => bytes(p) } as never), events: any[] = [];
    await s.load(); s.setClock(hour * 60); s.setCalendar(20, 4); if (o.weather) s.setWeather(o.weather as never);
    const f = { x: o.x ?? at.x, z: o.z ?? at.z }; const pl = phones.filter((p) => !(s as any).park.inRoad(p.x - Math.sin(p.yaw), p.z - Math.cos(p.yaw)) && Math.hypot(p.x - f.x, p.z - f.z) < 400).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0];
    const p1 = spot(s, f.x - 12, f.z + 30); // (along the block: the nearest sidewalk to +30, +22 is the tip where Broadway's two sidewalks meet, no place to drop a roll of silk)
    s.setScenes({ places: { steam: [p1], grinder: [p1], silk: [p1] } });
    for (const w of STAGED) if (w.needs) s.sceneReady(w.id); s.sceneState({ date: '1974-07-13', quiet: !!o.quiet }); s.on('scene' as never, ((e: any) => events.push({ ...e, t: (s as any).core.t })) as never);
    const C = (s as any).core; if (true) (s.scenes as any).lastNear = -1e9;
    const run = (secs: number, each?: () => void, foc = f) => { for (let k = 0; k < Math.round(secs / DT); k++) { each?.(); s.setView(foc.x, foc.z, -1, 0, 70); C.actors = [{ id: 'player', x: foc.x, z: foc.z, vx: 0, vz: 0, radius: 0.35, kind: 'player' }]; s.update(DT, foc); s.setClock(hour * 60 + (hour === 12 ? 0.5 : 0)); } };
    return { s, C, events, run, f, pl };
  };
  const at0: Record<string, number> = { 'wonder.pay_phone': 17, 'wonder.steam_warm': 4.6, 'wonder.bronze_smiths': 12, 'wonder.gold_street': 20.2, 'wonder.tower_quarters': 22, 'wonder.grinder': 11, 'wonder.falling_silk': 10 };
  for (const w of STAGED) for (let go = 0; go < 3; go++) { // (somebody may stand at the phone all that time: then it ends without anyone answering, and a later hour must do)
    const probe = await make(at0[w.id] + (w.id === 'wonder.pay_phone' ? go : 0), w.id === 'wonder.steam_warm' ? {} : { weather: 'clear' }); let { f } = probe;
    if (w.id === 'wonder.pay_phone') f = { x: probe.pl.x + 9, z: probe.pl.z }; else if (w.id === 'wonder.tower_quarters') f = { x: 75, z: -150 };
    const only = STAGED.filter((q) => q.id !== w.id).map((q) => q.id); (probe.s.scenes as any).list = (probe.s.scenes as any).list.filter((q: any) => !only.includes(q.id)); if (w.weather === 'afterRain') (probe.s.scenes as any).rained = 0;
    const doing = new Set<string>(); let off = 0, through = 9; probe.run(200, () => { const L = probe.s.scenes.live; if (L) for (const a of L.cast) { const p = probe.C.pedById.get(a.ped); if (p?.state === 'act' && p.actName) doing.add(p.actName); if (w.id === 'wonder.pay_phone' && p) through = Math.min(through, Math.hypot(p.x - L.x, p.z - L.z)); if (p?.actName === 'use_payphone') off = Math.max(off, Math.hypot(p.x - L.x + Math.sin(L.yaw) * 0.75, p.z - L.z + Math.cos(L.yaw) * 0.75)); } }, f); if (through < 0.45) fail.push(`scenes: somebody walked through the phone (${through.toFixed(2)} m)`); if (off > 0.35) fail.push(`scenes: ${off.toFixed(2)} m from where one stands at the phone`);
    const st = probe.s.scenes.stats, ev = probe.events; report[w.id] = { ...st, cues: ev.filter((e) => e.cue).map((e) => e.cue), line: ev.find((e) => e.line)?.line, doing: [...doing], took: ev.length ? +(ev.at(-1).t - ev[0].t).toFixed(0) : 0 };
    if (w.id === 'wonder.pay_phone' && go < 2 && st.broken && !st.ended) continue;
    if (st.started !== 1 || st.ended !== 1 || st.broken) fail.push(`scenes: ${w.id} started ${st.started}, ended ${st.ended}, broke up ${st.broken}`);
    const acts = w.parts.flatMap((p) => p.beats).filter((b) => 'act' in b).map((b) => (b as { act: string }).act); for (const a of acts) if (!doing.has(a)) { fail.push(`scenes: ${w.id}: nobody did '${a}'`); break; }
    break;
  }
  { // a mission on: none starts. A shot during one: it breaks up and everybody is let go
    const q = await make(17, { quiet: true, weather: 'clear' }), g = { x: q.pl.x + 9, z: q.pl.z }; q.run(60, undefined, g); if (q.s.scenes.stats.started) fail.push('scenes: one started during a mission');
    q.s.sceneState({ quiet: false }); q.run(90, () => { const L = q.s.scenes.live; if (L && q.C.t - L.t0 > 12 && !q.s.scenes.stats.broken) q.s.emit({ type: 'gunfire', x: g.x, z: g.z, byPlayer: true }); }, g);
    report.shot = { ...q.s.scenes.stats }; if (q.s.scenes.stats.started !== 1 || q.s.scenes.stats.broken !== 1) fail.push(`scenes: a shot during one: ${JSON.stringify(q.s.scenes.stats)}`);
    if (q.C.peds.some((p: any) => p.alive && p.state === 'act' && p.timer > 1e6 && !p.goal && p.id !== (q.s as any).hotels?.man)) /* (the hotel's doorman stands there all day) */ fail.push('scenes: somebody was left standing for ever');
  }
  return { fail, report };
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const k = process.argv.indexOf('--seed'), r = await runScenesTest(k > 0 ? +process.argv[k + 1] : 1974);
  console.log(JSON.stringify(r.report, null, 1)); console.log(r.fail.length ? 'FAIL\n  ' + r.fail.join('\n  ') : 'PASS'); process.exit(r.fail.length ? 1 : 0);
}
