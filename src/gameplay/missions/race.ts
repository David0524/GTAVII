/**
 * `chase.race` (narrative 76eb5fed, M10 o2c): a race to a destination against an NPC vehicle on the same route.
 * No timer. The rival rubber-bands so it's always close: it eases off when it gets away and pushes when the
 * player draws level or passes, so the result comes down to the last stretch. Losing is a story beat, not a fail.
 *
 * Progress is straight-line distance closed toward the destination, from each driver's own start (Manhattan's grid
 * keeps it honest enough over a few blocks). Pure: the facade feeds positions; sim applies `rivalSpeedMul`.
 */
export const RACE = {
  /** the rival aims to stay this far ahead (m of progress); the band keeps it between these multipliers of its pace */
  lead: 10, gain: 1 / 60, minMul: 0.75, maxMul: 1.35,
  /** arrived within this radius of the destination */
  arriveR: 18,
} as const;

export interface RaceState {
  to: [number, number]; rival: string;
  playerStart: number; rivalStart: number;
  done: null | 'won' | 'lost';
  rivalSpeedMul: number;
}

export function startRace(to: [number, number], rival: string, player: [number, number], rivalAt: [number, number]): RaceState {
  return { to, rival, playerStart: Math.hypot(to[0] - player[0], to[1] - player[1]), rivalStart: Math.hypot(to[0] - rivalAt[0], to[1] - rivalAt[1]), done: null, rivalSpeedMul: 1 };
}

/** One step: updates the rival's pace multiplier and settles the race when someone arrives. Returns the result once. */
export function stepRace(r: RaceState, player: [number, number], rivalAt: [number, number]): 'won' | 'lost' | null {
  if (r.done) return null;
  const pd = Math.hypot(r.to[0] - player[0], r.to[1] - player[1]), rd = Math.hypot(r.to[0] - rivalAt[0], r.to[1] - rivalAt[1]);
  if (pd <= RACE.arriveR || rd <= RACE.arriveR) { r.done = pd <= rd ? 'won' : 'lost'; return r.done; }
  const pp = r.playerStart - pd, rp = r.rivalStart - rd;
  const ahead = rp - pp; // rival's lead in metres of progress
  r.rivalSpeedMul = Math.max(RACE.minMul, Math.min(RACE.maxMul, 1 + (RACE.lead - ahead) * RACE.gain));
  return null;
}
