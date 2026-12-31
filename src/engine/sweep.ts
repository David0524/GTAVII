/**
 * M8, the sweep: her photograph has the police called. While she runs for the roofs three patrol cars stand at the curb of Eighth by W 39th, their lights turning, and four officers walk six
 * women to them, two to a car: coats on, nobody dragged (narrative, content/missions/back_stairs.json o4). They are ordinary walkers of the sim's, seen from afar; no camera goes to them.
 */
export interface SweepSim {
  startAgent?(s: object): unknown; stopAgent?(id: string, how?: 'remove' | 'ambient' | 'hold'): unknown; setGoal?(ped: number, goal: object | null): unknown;
  agentStates?: readonly { id: string; agentId: number; x: number; z: number; state: string }[];
}
export interface SweepDeps { sim: SweepSim | null; /** the cars at their curb, the nearest to the corner first, placed when they are not there yet; null: their street is not loaded */ cars(): { x: number; z: number }[] | null; carsGone(): void }
type Who = { who: 'officer' | 'woman'; /** metres up the avenue from the first car at the start */ off: number; /** stops once on the way and has it out with her officer */ argues?: boolean };
/** Three groups with an officer to each and one more at the end, a block apart: the first gets in while she runs, the last is still on its way when she looks down
 *  from the roof, about a minute later (all six were in by then) */
export const LINE: readonly Who[] = [
  { who: 'officer', off: 17 }, { who: 'woman', off: 19 }, { who: 'woman', off: 20.5 }, { who: 'officer', off: 62 }, { who: 'woman', off: 64 }, { who: 'woman', off: 65.5 },
  { who: 'officer', off: 106 }, { who: 'woman', off: 108, argues: true }, { who: 'woman', off: 109.5 }, { who: 'officer', off: 111.5, argues: true },
];
const BODY = { officer: 'npc.police_officer', woman: 'npc.strip_worker' } as const, IN_M = 2.6, PACE = 1.35, ARGUE_AT = 22, ARGUE_S = 7;

export function createSweep(d: SweepDeps) {
  let at: { x: number; z: number } | null = null, cars: { x: number; z: number }[] = [], t = 0; const on = new Map<string, Who & { sent: boolean; stood?: number }>(); let row = false;
  const id = (i: number) => `sweep${i}`;
  const clear = () => { for (const k of on.keys()) d.sim?.stopAgent?.(k, 'remove'); on.clear(); if (at) d.carsGone(); at = null; cars = []; t = 0; row = false; };
  /** each group its own car */ const carOf = (k: string) => cars[Math.min(cars.length - 1, Math.floor(+k.slice(5) / 3))];
  return {
    /** `going`: she is on the run, or on her way in to the bar after it */
    update(dt: number, going: boolean) {
      if (!going) { if (at) clear(); return; }
      if (!d.sim?.startAgent) return;
      if ((t -= dt) > 0) return; t = 0.5;
      if (!at) {
        cars = d.cars() ?? []; at = cars[0] ?? null; if (!at) return;
        // the sidewalk is east of the curb; the avenue runs along z, uptown is -z
        LINE.forEach((w, i) => { on.set(id(i), { ...w, sent: false }); const to = carOf(id(i)); d.sim!.startAgent!({ id: id(i), role: 'tail', body: 'foot', archetype: BODY[w.who], variant: i * 7 + 3, oblivious: true, noticeM: 0, speed: PACE, x: at!.x + 4, z: at!.z - w.off, route: [{ x: to.x + 4, z: to.z }] }); });
        return;
      }
      for (const v of d.sim.agentStates ?? []) {
        const w = on.get(v.id); if (!w) continue; const car = carOf(v.id), far = Math.hypot(v.x - car.x, v.z - car.z);
        // 'Look at her. Still arguing. Good.' (dlg.m08_roofs l3): she turns to him, he to her; then on they go
        if (w.argues && w.stood === undefined && (row || (w.who === 'woman' && far < ARGUE_AT))) { row = true; w.stood = ARGUE_S; const to = d.sim.agentStates!.find((q) => q.id !== v.id && on.get(q.id)?.argues); d.sim.setGoal?.(v.agentId, { act: w.who === 'woman' ? 'argue' : 'stand', ...(to ? { x: to.x, z: to.z } : {}), duration: ARGUE_S }); }
        if (w.stood !== undefined && w.stood > 0) { if ((w.stood -= 0.5) <= 0) d.sim.setGoal?.(v.agentId, { kind: 'goto', x: car.x + 4, z: car.z, speed: PACE }); continue; }
        // the last steps straight to it: the women get in at the back door, the officers stay beside it
        if (!w.sent && (v.state === 'arrived' || far < 12)) { w.sent = true; d.sim.setGoal?.(v.agentId, { kind: 'goto', x: car.x + (w.who === 'officer' ? 3 : 1.4), z: car.z + (w.who === 'officer' ? (w.off % 4) - 2 : 0.6), speed: PACE, direct: true }); }
        if (w.sent && w.who === 'woman' && far < IN_M + 1) { d.sim.stopAgent?.(v.id, 'remove'); on.delete(v.id); }
      }
    },
    clear,
    get walking() { return on.size; },
  };
}
