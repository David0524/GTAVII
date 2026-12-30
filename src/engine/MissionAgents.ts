/**
 * The sim's mission agents (sim.startAgent, docs/SIM_PROGRESS.md) for the mission runtime: one man or one car to chase,
 * tail, shake off or race. The sim may run in a worker, so the answer to begin() is an event or silence, never the return.
 */
import type { AgentSpec, AgentState } from '../mission/chase';
import { VEHICLE_CLASSES } from '../shared/traffic';

const ID = 'mission';
/** the sim's name for a class of car: content and vehicles write 'boxtruck', the sim 'box_truck', and a name it does not know stopped the whole step
 *  (M10's race never began: it asked for a 'truck') */
const ALIAS: Record<string, string> = { coupe: 'hardtop', fire: 'fire_engine', van: 'panel_van', truck: 'box_truck' };
export const simClass = (n: string, c = ALIAS[n] ?? n): string => VEHICLE_CLASSES.find((k) => k === c || k.replace(/_/g, '') === c.replace(/_/g, '')) ?? 'sedan';
interface View extends AgentState { id: string; agentId: number }
export interface AgentSim {
  startAgent?(s: object): number; stopAgent?(id: string, how?: 'remove' | 'ambient' | 'hold'): boolean; setGoal?(ped: number, goal: object | null): unknown; readonly agentStates?: readonly View[];
  on?(type: 'missionAgent', cb: (e: { id: string; what: string; reason?: string }) => void): unknown;
}
export interface MissionAgents { begin(s: AgentSpec): void; state(): AgentState | 'failed' | null; end(how: 'hold' | 'ambient' | 'remove'): void; /** who was held walks on to there, and stands */ walk(x: number, z: number): boolean }

/** null when this sim has no agents. `vclass`: the class of a mission car role; `held`: he is the sim's ped from now on (null: no more). */
export function createMissionAgents(sim: AgentSim | null, vclass: (role: string) => string, held: (who: string, ped: number | null) => void = () => {},
  /** gameplay's tackle: `on` marks him as one to bring down (null: no more); `hit` says whether that has been done */
  tackle?: { on(ped: number | null): void; hit(): boolean }): MissionAgents | undefined {
  if (!sim?.startAgent) return undefined;
  let who: string | null = null, failed = false, gone = false, n = 0, quarry = false, marked = false;
  sim.on?.('missionAgent', (e) => { if (e.id !== `${ID}${n}`) return; if (e.what === 'failed') { failed = true; console.info(`[agents] ${who}: ${e.reason ?? 'not placed'}`); } else if (e.what === 'gone') gone = true; });
  const view = () => sim.agentStates?.find((v) => v.id === `${ID}${n}`) ?? null;
  return {
    begin(s) {
      if (who) { sim.stopAgent!(`${ID}${n}`, 'remove'); held(who, null); }
      if (marked) tackle?.on(null); marked = false; quarry = s.role === 'quarry' && s.body === 'foot';
      who = s.who; failed = gone = false; n++; // a new handle each time: a late word about the last one is not about this one
      const role = s.who.startsWith('vehicle_role.');
      sim.startAgent!({ id: `${ID}${n}`, role: s.role, body: s.body, ...(s.race ? { race: true } : {}), ...(s.waits ? { waits: s.waits } : {}), ...(s.level ? { level: s.level } : {}), ...(s.speed ? { speed: s.speed } : {}), x: s.x, z: s.z, route: s.route, ...(s.noticeM === 0 ? { oblivious: true, noticeM: 0.01 } : { noticeM: s.noticeM }), // oblivious: sim cd626033 on; the tiny reach is for one before it
        ...(s.body === 'car' ? { vclass: simClass(role ? vclass(s.who) : /cab/.test(s.who) ? 'taxi' : /truck/.test(s.who) ? 'box_truck' : 'sedan') } : { cast: s.who }) });
    },
    state() { if (!who) return null; if (failed) return 'failed'; if (gone) return null; const v = view(); if (!v || !quarry || !tackle) return v;
      if (!marked) { marked = true; tackle.on(v.agentId); } return { ...v, tackled: tackle.hit() }; },
    walk(x, z) { const v = who ? view() : null; if (!v || !sim.setGoal) return false; sim.setGoal(v.agentId, { kind: 'goto', x, z, speed: 1.4, ...(Math.hypot(v.x - x, v.z - z) < 14 ? { direct: true } : {}) }); return true; },
    end(how) { if (!who) return; if (marked) tackle?.on(null); marked = quarry = false; const v = view(); if (how === 'hold' && v) held(who, v.agentId); else held(who, null); sim.stopAgent!(`${ID}${n}`, how); if (how !== 'hold') who = null; },
  };
}
