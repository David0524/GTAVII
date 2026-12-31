/**
 * Food of the story's moments, ready to put down: `serve(roomFood, FOOD_SCENES.m12.half)` is one change on the table, `clear(roomFood, FOOD_SCENES.m12.half)` ends it.
 * Nobody ever has to eat: every scene also works if the plate stays as it was served. Pieces for a hand are listed with each scene (RoomFood.hold).
 */
import type { Placed } from './dish';
import type { RoomFood } from './RoomFood';
export interface FoodScene { room: string; /** the group it takes the place of (places.ts) or its own name */ name: string; places: readonly Placed[] }
const E = Math.PI / 2, MERCY = 'interior.herald_lunch_counter', MA = 'interior.carmen_apartment';
/** Teddy on the stool at z 8.25, Ruth Calloway at 8.85, both facing -x; Delphine at 4.05 */
const mercy = (pie: string, his: string, hers: string): FoodScene => ({ room: MERCY, name: '#end', places: [
  { dish: pie, x: 2.17, y: 1.002, z: 8.25, yaw: E + (pie === 'pie' ? 0.35 : 0.1) }, { dish: 'setting', x: 2.2, y: 1.002, z: 8.25, yaw: E }, { dish: his, x: 2.03, y: 1.0, z: 8.02, yaw: E + 0.5 }, { dish: hers, x: 2.04, y: 1.0, z: 8.64, yaw: E + 0.2 }] });
/** the talk with Calloway: a tuna sandwich before each, the coffees half drunk. She never touches hers */
const tunas = (his: string): FoodScene => ({ room: MERCY, name: '#end', places: [
  { dish: his, x: 2.17, y: 1.002, z: 8.25, yaw: E + 0.15 }, { dish: 'tuna', x: 2.17, y: 1.002, z: 8.85, yaw: E - 0.2 }, { dish: 'coffee_half', x: 2.03, y: 1.0, z: 8.02, yaw: E + 0.5 }, { dish: 'coffee_half', x: 2.04, y: 1.0, z: 8.61, yaw: E + 0.2 }] });
const delphine = (cup: string): FoodScene => ({ room: MERCY, name: 'm12_delphine', places: [{ dish: cup, x: 2.05, y: 1.0, z: 3.84, yaw: E + 0.3 }] });
const ma = (l: string, m: string, r: string): FoodScene => ({ room: MA, name: '#table', places: [
  { dish: 'pernil', x: -0.27, y: 11.586, z: 6.43, yaw: 1.75 }, { dish: 'ma_sides', x: -0.55, y: 11.586, z: 6.43, yaw: 0 },
  { dish: l, x: -0.88, y: 11.586, z: 6.43, yaw: -E }, { dish: m, x: -0.6, y: 11.586, z: 6.68, yaw: 0 }, { dish: r, x: -0.6, y: 11.586, z: 6.18, yaw: Math.PI }] });
export const FOOD_SCENES = {
  /** M12, Mercy's at 12:30. In the hand: 'fork_held' with 'pie_bite' in the same frame, 'cup_held', 'cup_held_half' */
  m12: { served: mercy('pie', 'coffee', 'coffee'), half: mercy('pie_half', 'coffee_half', 'coffee_half'), done: mercy('pie_end', 'coffee_end', 'coffee_half'), tuna: tunas('tuna'), tunaHalf: tunas('tuna_half'), delphine: delphine('coffee'), delphineHalf: delphine('coffee_half') },
  /** M7, dinner at Ma's; then the plate she gives him, 'plate_foil', in both hands on the way (hold), and on the sergeant's desk */
  m7: { dinner: ma('pernil_plate', 'pernil_plate', 'pernil_plate'), eaten: ma('pernil_plate_end', 'pernil_plate_end', 'pernil_plate_end'),
    /** she has wrapped his: it stands at his place, ready to be taken */
    wrapped: { room: MA, name: '#table', places: [{ dish: 'plate_foil', x: -0.6, y: 11.586, z: 6.66, yaw: 0.4 }, { dish: 'pernil_plate_end', x: -0.88, y: 11.586, z: 6.43, yaw: -E }, { dish: 'ma_sides', x: -0.55, y: 11.586, z: 6.43, yaw: 0 }] },
    desk: { room: 'interior.station_house_desk', name: 'm7_plate', places: [{ dish: 'plate_foil', x: 5.38, y: 1.5, z: 5.95, yaw: 0.4 }] } },
} satisfies Record<string, Record<string, FoodScene>>;
/** On the street the food lies on the cart (CartFood) and in the hand: hold these, in Movement's hand frame. M5: the pretzel cart in sight of Lisle's door. M10: the coffee cart in the Flower District */
export const STREET_BITES = { coffee: ['coffee_paper_held'], pretzel: ['pretzel_held', 'pretzel_torn_a', 'pretzel_torn_a_end'], roll: ['roll_held', 'roll_held_half'] } as const;
type Table = Pick<RoomFood, 'place'>;
export const serve = (f: Table, s: FoodScene) => f.place(s.room, s.name, s.places);
/** back to how the room is when no story is on */
export const clear = (f: Table, s: FoodScene) => f.place(s.room, s.name, null);
