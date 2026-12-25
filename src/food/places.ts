/** Which food stands where, in each room's own frame (metres; the street door is at small z). Names of rooms are the interiors' ids; '#name' after one is a second group with its own picture sheet. */
import type { Placed } from './dish';
const E = Math.PI / 2;   // the eater sits on the high-x side of the counter
export const FOOD_PLACES: Record<string, Placed[]> = {
  // Mercy's: breakfast at one stool, a Reuben at the next, a plate somebody has left
  'interior.herald_lunch_counter': [
    { dish: 'eggs', x: 2.0, y: 1.0, z: 5.1, yaw: E }, { dish: 'setting', x: 2.03, y: 1.0, z: 5.1, yaw: E }, { dish: 'coffee', x: 1.86, y: 1.0, z: 4.88, yaw: E + 0.5 }, { dish: 'ketchup', x: 1.8, y: 1.0, z: 5.27, yaw: E + 0.95 },
    { dish: 'reuben', x: 1.99, y: 1.0, z: 5.66, yaw: E + 0.2 }, { dish: 'eggs_end', x: 1.98, y: 1.0, z: 6.7, yaw: E - 0.3 }, { dish: 'coffee_half', x: 1.84, y: 1.0, z: 5.44, yaw: E + 0.4 },
    { dish: 'tuna', x: 2.0, y: 1.0, z: 3.75, yaw: E }, { dish: 'tuna_half', x: 1.98, y: 1.0, z: 8.35, yaw: E + 0.2 }, { dish: 'tuna_end', x: 1.98, y: 1.0, z: 9.1, yaw: E - 0.2 },
  ],
  // the Royal: pie and coffee at one table, what is left of them at the next
  'interior.royal_cafeteria': [
    { dish: 'pie', x: 6.52, y: 0.75, z: 2.56, yaw: 0 }, { dish: 'coffee', x: 6.71, y: 0.75, z: 2.44, yaw: 0.5 },
    { dish: 'pie_end', x: 6.52, y: 0.75, z: 4.76, yaw: 0.2 }, { dish: 'coffee_end', x: 6.35, y: 0.75, z: 4.62, yaw: -0.4 },
  ],
  'interior.iron_gate': [{ dish: 'porterhouse', x: 5.6, y: 0.75, z: 2.47, yaw: 0 }, { dish: 'setting_wide', x: 5.6, y: 0.75, z: 2.52, yaw: 0 }],
  'interior.hanyang_house': [{ dish: 'hanyang', x: 6.42, y: 0.75, z: 2.92, yaw: 0 }],
  // Zelnick's counter: the case (seven trays a deck), a pastrami half sliced on the board, the steam box full, two bowls of pickles. Seen by who waits in line (-x)
  'interior.zelnicks': [
    ...([['case_knish', 'case_beef'], ['case_whole', 'case_turkey'], ['case_slaw', 'case_corned'], ['case_potato', 'case_tongue'], ['case_whole', 'case_salami'], ['case_liver', 'case_beef'], ['case_knish', 'case_corned']] as const).flatMap(([low, up], i): Placed[] => {
      const z = 4.37 - i * 0.325; return [{ dish: low, x: 11.45, y: 0.543, z, yaw: -E }, { dish: up, x: 11.46, y: 0.881, z, yaw: -E }]; }),
    { dish: 'pastrami_board', x: 11.47, y: 1.05, z: 5.3, yaw: -E }, { dish: 'steam_meats', x: 11.49, y: 1.044, z: 6.5, yaw: -E },
    { dish: 'pickle_bowl', x: 11.47, y: 1.0, z: 7.3, yaw: 0.4 }, { dish: 'pickle_bowl', x: 11.49, y: 1.0, z: 7.6, yaw: 2.6 },
  ],
  // and at two of its tables
  'interior.zelnicks#tables': [{ dish: 'pastrami', x: 3.7, y: 0.755, z: 4.93, yaw: 0 }, { dish: 'pastrami_half', x: 5.45, y: 0.755, z: 6.12, yaw: Math.PI }],
  'interior.penn_station_concourse': [{ dish: 'frank', x: 26.74, y: -3.95, z: 23.45, yaw: -E + 0.12 }, { dish: 'frank', x: 26.76, y: -3.95, z: 24.5, yaw: -E - 0.25 }],   // Nadine's counter
};
