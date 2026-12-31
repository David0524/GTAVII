/**
 * Where food is served in story rooms (src/food): the room keeps its own cups, plates, condiments and ashtrays away from these spots and gives
 * each a marker of type 'food'. Meters in the room's own frame, y = the top it stands on, yaw = the way the eater faces (0 = toward -z);
 * w and d: the free width and depth. Food edits this list; a traced room needs a new trace after a change (tools/interiors/bakeRooms.ts).
 */
export interface FoodSpot { x: number; y: number; z: number; yaw: number; w: number; d: number }
const E = Math.PI / 2, at = (x: number, y: number, z: number, yaw: number, w = 0.6, d = 0.4): FoodSpot => ({ x, y, z, yaw, w, d });
export const FOOD_SPOTS: Record<string, FoodSpot[]> = {
  'interior.herald_lunch_counter': [3.45, 5.25, 5.85, 6.45, 8.25, 8.85].map((z) => at(2.17, 1.0, z, E, 0.5)),
  'interior.zelnicks': [at(1.35, 0.755, 2.13, 0, 0.5, 0.36), at(3.7, 0.755, 4.93, 0, 0.5, 0.36), at(5.45, 0.755, 6.12, Math.PI, 0.5, 0.36)],   // the first is Royce Tackett's (Mayonnaise)
  'interior.royal_cafeteria': [at(6.52, 0.75, 2.56, 0), at(6.52, 0.75, 4.76, 0)],
  'interior.carmen_apartment': [at(-0.88, 11.586, 6.43, -E, 0.24, 0.24), at(-0.6, 11.586, 6.68, Math.PI, 0.24, 0.24), at(-0.6, 11.586, 6.18, 0, 0.24, 0.24)],   // dinner at Ma's (M7); her roast stands at -0.27, 6.43
  'interior.iron_gate': [at(5.6, 0.75, 2.47, 0, 0.7, 0.5)],
  'interior.hanyang_house': [at(6.42, 0.75, 2.92, 0, 0.7, 0.7), at(3.8, 0.75, 6.8, 0, 0.7, 0.7)],
};
/** what food has standing about besides: no marker, but nothing of the room's on it. x, z, half widths */
const KEPT: Record<string, [number, number, number, number][]> = { 'interior.herald_lunch_counter': [[1.79, 4.81, 0.16, 0.16], [1.99, 4.62, 0.09, 0.09]] };
/** is this place kept free for food? r: how far the thing reaches */
export const foodHere = (unit: string, x: number, z: number, r = 0.05) => !!KEPT[unit]?.some(([a, b, w, d]) => Math.abs(x - a) < w + r && Math.abs(z - b) < d + r) || !!FOOD_SPOTS[unit]?.some((s) => { const side = Math.abs(Math.sin(s.yaw)) > 0.7, hx = (side ? s.d : s.w) / 2 + r, hz = (side ? s.w : s.d) / 2 + r; return Math.abs(x - s.x) < hx && Math.abs(z - s.z) < hz; });
