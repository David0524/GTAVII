/** Light coming in through an interior's street windows: one function for the game and the test page, so a room judged on
 *  the test page shows what the game shows. */
import type { Color } from 'three';

/** Brightness of a street window at noon next to the rooms' lamps (a lamp-lit wall is about 0.4). A real one is some fifty
 *  times brighter than that wall; `traced` goes with the baker's own curve for
 *  window light (tools/interiors/bakeRooms.ts), which holds the strong light by the window back and lifts the weak light across the room. Rooms whose light is
 *  not traced yet (roomLight.json) keep the level their windows were tuned to. */
export const daylight = { traced: 5 };

/** day: 0 night .. 1 day. power: 1, less in a blackout (the street outside is dark too). */
export function windowLight(out: Color, day: number, traced: boolean, power = 1): Color {
  const a = (1 - day) * power;
  if (!traced) return out.setRGB(0.2 * a + 1.52 * day, 0.25 * a + 1.44 * day, 0.26 * a + 1.36 * day);
  const d = daylight.traced * day;
  return out.setRGB(0.08 * a + d, 0.1 * a + d, 0.104 * a + d * 1.02);   // street lamps and signs at night, open sky and facades by day
}

/** did this interior get its traced light (its probes know where the light comes from), or the quick bake? */
export const isTraced = (cells: { irradiance?: { traced?: boolean } }[]): boolean => cells.some((c) => !!c.irradiance?.traced);
