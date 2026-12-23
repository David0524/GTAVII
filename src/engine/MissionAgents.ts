/**
 * The sim's mission agents (sim.startAgent, docs/SIM_PROGRESS.md) for the mission runtime: one man or one car to chase,
 * tail, shake off or race. The sim may run in a worker, so the answer to begin() is an event or silence, never the return.
 */
import type { AgentSpec, AgentState } from '../mission/chase';

const ID = 'mission';
interface View extends AgentState { id: string; agentId: number }
export interface AgentSim {
  startAgent?(s: object): number; stopAgent?(id: string, how?: 'remove' | 'ambient' | 'hold'): boolean; readonly agentStates?: readonly View[];
  on?(type: 'missionAgent', cb: (e: { id: string; what: string; reason?: string }) => void): unknown;
}
export interface MissionAgents { begin(s: AgentSpec): void; state(): AgentState | 'failed' | null; end(how: 'hold' | 'ambient' | 'remove'): void }

/** null when this sim has no agents. `vclass`: the class of a mission car role; `held`: he is the sim's ped from now on (null: no more). */
export function createMissionAgents(sim: AgentSim | null, vclass: (role: string) => string, held: (who: string, ped: number | null) => void = () => {}): MissionAgents | undefined {
  if (!sim?.startAgent) return undefined;
  let who: string | null = null, failed = false, gone = false, n = 0;
  sim.on?.('missionAgent', (e) => { if (e.id !== `${ID}${n}`) return; if (e.what === 'failed') { failed = true; console.info(`[agents] ${who}: ${e.reason ?? 'not placed'}`); } else if (e.what === 'gone') gone = true; });
  const view = () => sim.agentStates?.find((v) => v.id === `${ID}${n}`) ?? null;
  return {
    begin(s) {
      if (who) { sim.stopAgent!(`${ID}${n}`, 'remove'); held(who, null); }
      who = s.who; failed = gone = false; n++; // a new handle each time: a late word about the last one is not about this one
      const role = s.who.startsWith('vehicle_role.');
      sim.startAgent!({ id: `${ID}${n}`, role: s.role, body: s.body, x: s.x, z: s.z, route: s.route, ...(s.noticeM === 0 ? { oblivious: true, noticeM: 0.01 } : { noticeM: s.noticeM }), // oblivious: sim cd626033 on; the tiny reach is for one before it
        ...(s.body === 'car' ? { vclass: role ? vclass(s.who) : /cab/.test(s.who) ? 'taxi' : /truck/.test(s.who) ? 'truck' : 'sedan' } : { cast: s.who }) });
    },
    state() { if (!who) return null; if (failed) return 'failed'; return gone ? null : view(); },
    end(how) { if (!who) return; const v = view(); if (how === 'hold' && v) held(who, v.agentId); else held(who, null); sim.stopAgent!(`${ID}${n}`, how); if (how !== 'hold') who = null; },
  };
}
