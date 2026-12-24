/** Which food stands where, in each room's own frame (metres; the street door is at small z). Names of rooms are the interiors' ids. */
import type { Placed } from './dish';
const E = Math.PI / 2;   // the eater sits on the high-x side of the counter
export const FOOD_PLACES: Record<string, Placed[]> = {
  'interior.herald_lunch_counter': [{ dish: 'eggs', x: 2.0, y: 1.0, z: 5.1, yaw: E }, { dish: 'coffee', x: 1.88, y: 1.0, z: 4.9, yaw: E + 0.5 }, { dish: 'pastrami', x: 1.99, y: 1.0, z: 5.66, yaw: E + 0.2 }],
  'interior.iron_gate': [{ dish: 'sirloin', x: 5.6, y: 0.75, z: 2.5, yaw: 0 }],
  'interior.penn_station_concourse': [{ dish: 'frank', x: 26.74, y: -3.95, z: 23.45, yaw: -E + 0.12 }, { dish: 'frank', x: 26.76, y: -3.95, z: 24.5, yaw: -E - 0.25 }],   // Nadine's counter
};
