/** Which food stands where, in each room's own frame (metres; the street door is at small z). Names of rooms are the interiors' ids; '#name' after one is a second group with its own picture sheet. */
import type { Placed } from './dish';
const E = Math.PI / 2;   // the eater sits on the high-x side of the counter
export const FOOD_PLACES: Record<string, Placed[]> = {
  // Mercy's: breakfast at one stool, a Reuben at the next, plates somebody has left. The stools' roots are at x 2.63, every 0.60 m from z 3.45; a plate stands 0.46 m before one, within easy reach
  'interior.herald_lunch_counter': [
    { dish: 'eggs', x: 2.17, y: 1.0, z: 5.25, yaw: E }, { dish: 'setting', x: 2.2, y: 1.0, z: 5.25, yaw: E }, { dish: 'coffee', x: 2.03, y: 1.0, z: 5.03, yaw: E + 0.5 }, { dish: 'ketchup', x: 1.9, y: 1.0, z: 5.42, yaw: E + 0.95 },
    { dish: 'reuben', x: 2.15, y: 1.0, z: 5.85, yaw: E + 0.2 }, { dish: 'eggs_end', x: 2.15, y: 1.0, z: 6.45, yaw: E - 0.3 }, { dish: 'coffee_half', x: 1.99, y: 1.0, z: 5.62, yaw: E + 0.4 },
    { dish: 'tuna', x: 2.17, y: 1.0, z: 3.45, yaw: E },
    { dish: 'cake_stand', x: 1.79, y: 1.0, z: 4.81, yaw: E + 0.2 }, { dish: 'cake_slice', x: 1.99, y: 1.0, z: 4.62, yaw: E - 0.2 },   // the layer cake under its glass, and a slice of it
  ],
  // its far end by itself: M12 puts Teddy's pie and two coffees there (scenes.ts)
  'interior.herald_lunch_counter#end': [{ dish: 'tuna_half', x: 2.15, y: 1.0, z: 8.25, yaw: E + 0.2 }, { dish: 'tuna_end', x: 2.15, y: 1.0, z: 8.85, yaw: E - 0.2 }],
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
  // on top of the glass case, at the eye of who waits: bagels, seeded rolls, ryes, dried sausages
  'interior.zelnicks#bread': [{ dish: 'deli_bagels', x: 11.63, y: 1.28, z: 4.31, yaw: -E }, { dish: 'deli_rolls', x: 11.63, y: 1.28, z: 3.86, yaw: -E }, { dish: 'deli_loaves', x: 11.64, y: 1.28, z: 3.21, yaw: -E }, { dish: 'deli_sausages', x: 11.62, y: 1.28, z: 2.48, yaw: -E },
    { dish: 'deli_loaves', x: 13.12, y: 0.92, z: 7.42, yaw: -E }],
  // and at two of its tables
  'interior.zelnicks#tables': [{ dish: 'pastrami', x: 3.7, y: 0.755, z: 4.93, yaw: 0 }, { dish: 'pastrami_half', x: 5.45, y: 0.755, z: 6.12, yaw: Math.PI }],
  // Ma's flat: three clean plates laid (a scene puts its own dinner under the same name, '#table'), and in her kitchen what stands on the range, by the sink and in it
  'interior.carmen_apartment#table': [{ dish: 'ma_plate', x: -0.88, y: 11.585, z: 6.43, yaw: -E }, { dish: 'ma_plate', x: -0.6, y: 11.585, z: 6.68, yaw: 0 }, { dish: 'ma_plate', x: -0.6, y: 11.585, z: 6.18, yaw: Math.PI }],
  'interior.carmen_apartment#kitchen': [{ dish: 'found_pan', x: 2.235, y: 11.757, z: 9.793, yaw: -1.25 }, { dish: 'found_pot', x: 1.92, y: 11.753, z: 10.21, yaw: 0.6 }, { dish: 'found_shaker', x: 0.48, y: 11.742, z: 9.93, yaw: 0.4 }, { dish: 'found_colander', x: 0.9, y: 11.565, z: 10.05, yaw: 0.5 }],
  'interior.penn_station_concourse': [{ dish: 'frank', x: 26.74, y: -3.95, z: 23.45, yaw: -E + 0.12 }, { dish: 'frank', x: 26.76, y: -3.95, z: 24.5, yaw: -E - 0.25 }],   // Nadine's counter
};
/** triangles a group may draw at once, where it is not FoodSet's own limit: at Zelnick's case two groups are seen together, 30,000 in all */
export const FOOD_BUDGET: Record<string, number> = { 'interior.zelnicks': 18000, 'interior.zelnicks#bread': 12000 };
/** triangles for all groups of a room together, a scene's too: the nearest group takes first. Mercy's long counter may have 28,000, glass and steam with it */
export const ROOM_BUDGET: Record<string, number> = { 'interior.herald_lunch_counter': 27000 };
/** what all guests of a room may have before them (GuestFood) */
export const GUEST_BUDGET = 14000;
