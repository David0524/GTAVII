/**
 * What guests have before them: plates and cups on the counter or table of every seat somebody sits at, each at another stage of the meal.
 * Interiors' seats say where a plate and a cup have room (`sitting.plate`, `sitting.cup`), the sim who sits where. A guest who leaves leaves an empty plate, which is cleared
 * a minute later. For a visit one watches (Movement's LunchVisit) `visit()` hands out the places and moves fork, bite and cup with his hands.
 */
import * as THREE from 'three/webgpu';
import type { Placed } from './dish';
import type { RoomFood } from './RoomFood';
import { FOOD_PLACES } from './places';

/** a seat as Interiors.slots() gives it: in the world, yaw = the way the sitter faces (sin, cos) */
export interface Seat { id: string; role: string; x: number; y: number; z: number; yaw: number; pose?: string; sitting?: { table?: number; plate?: [number, number]; cup?: [number, number] } }
type Stages = readonly [string, string, string];
interface Menu { /** from this hour on */ from: number; to: number; dishes: readonly Stages[]; cup?: Stages; /** how many have only something to drink */ dry: number }
const COFFEE: Stages = ['coffee', 'coffee_half', 'coffee_end'], EGGS: Stages = ['eggs', 'eggs_half', 'eggs_end'], TUNA: Stages = ['tuna', 'tuna_half', 'tuna_end'], REUBEN: Stages = ['reuben', 'reuben_half', 'reuben_end'], PASTRAMI: Stages = ['pastrami', 'pastrami_half', 'pastrami_end'], PIE: Stages = ['pie', 'pie_half', 'pie_end'], STEAK: Stages = ['porterhouse', 'porterhouse_half', 'porterhouse_end'];
const beer = (d: string): Stages => [d, d, d];
/** one picture sheet a menu: a room's guests are one draw. The first that fits the hour */
export const MENUS: Record<string, readonly Menu[]> = {
  coffee: [{ from: 5, to: 11, dishes: [EGGS], cup: COFFEE, dry: 0.4 }, { from: 11, to: 29, dishes: [TUNA, REUBEN, TUNA, EGGS], cup: COFFEE, dry: 0.3 }],
  deli: [{ from: 0, to: 24, dishes: [PASTRAMI], cup: COFFEE, dry: 0.25 }],
  cafeteria: [{ from: 0, to: 24, dishes: [PIE], cup: COFFEE, dry: 0.5 }],
  chop: [{ from: 0, to: 24, dishes: [STEAK], cup: COFFEE, dry: 0.15 }],
  bar: [{ from: 0, to: 24, dishes: [beer('beer_short'), beer('highball'), beer('beer_short')], dry: 0 }],
};
/** which menu a room has, by its id or its kind of shop */
export function menuOf(id: string, kind = ''): string | null {
  if (/zelnick/.test(id)) return 'deli'; if (/iron_gate|chop_?house/.test(id)) return 'chop'; if (/cafeteria|automat/.test(id)) return 'cafeteria'; if (/lunch_counter|coffee|luncheonette/.test(id)) return 'coffee';
  return kind === 'coffee_shop' || kind === 'diner' ? 'coffee' : kind === 'deli' ? 'deli' : kind === 'bar' ? 'bar' : null;
}
const hash = (s: string, n: number) => { let h = 2166136261 ^ n; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** seconds a stage lasts, how long the empty plate stays, and how many guests of a room are served at once */
export const STAGE_S = 150, LEFT_S = 60, MOST = 12;
export interface Course { plate: Stages | null; cup: Stages | null; stage: number }
export function orderFor(menu: string, seat: string, sitting: number, hour: number): Course {
  const M = MENUS[menu], m = M.find((q) => hour >= q.from && hour < q.to) ?? M.find((q) => hour + 24 >= q.from && hour + 24 < q.to) ?? M[0], u = hash(seat, sitting), only = u < m.dry && !!m.cup;
  return { plate: only ? null : m.dishes[Math.floor(hash(seat, sitting + 101) * m.dishes.length)], cup: m.cup && (only || hash(seat, sitting + 7) < 0.75) ? m.cup : null, stage: Math.floor(hash(seat, sitting + 31) * 3) };
}
/** plate and cup of one seat, in the frame `to` leads to. The dish's yaw 0 has its eater at +z */
export function setPlace(s: Seat, c: Course, stage: number, to: (x: number, z: number) => [number, number], turn: number, down = 0): Placed[] {
  const t = s.sitting; if (t?.table === undefined) return []; const f = [Math.sin(s.yaw), Math.cos(s.yaw)], r = [-f[1], f[0]], out: Placed[] = [];
  const at = (dish: string, o: [number, number], yaw: number) => { const [x, z] = to(s.x + f[0] * o[0] + r[0] * o[1], s.z + f[1] * o[0] + r[1] * o[1]); out.push({ dish, x, y: t.table! - down, z, yaw: s.yaw + Math.PI + turn + yaw }); }, j = (n: number) => hash(s.id, n) - 0.5;
  if (c.plate && t.plate) at(c.plate[stage], t.plate, j(3) * 0.5); if (c.cup && t.cup) at(c.cup[Math.min(2, stage)], t.cup, 0.5 + j(4) * 0.5); return out;
}
/** how the cup in the hand stands when it rests: turned this much from the coffee on its saucer (docs/food/USE.md) */
const HANDLE = -2.1778;
interface Guest { seat: Seat; course: Course; since: number; left: number; served: boolean }
interface Room { id: string; menu: string; seats: Seat[]; now: Map<string, Guest>; visits: Set<string>; n: number; key: string; turn: number; /** the room's floor in the world */ oy: number }
type Held = ReturnType<RoomFood['hold']>;
/** as much of Movement's Meal as is needed here */
export interface MealView { held: 'fork' | 'cup' | null; loaded: boolean; fork: { p: THREE.Vector3; q: THREE.Quaternion }; cup: { p: THREE.Vector3; q: THREE.Quaternion } }
export class GuestFood {
  private rooms = new Map<string, Room>(); private age = 0; private t = 0;
  constructor(private food: RoomFood, private o: { /** everybody sitting in a room now (world) */ sitters: () => Iterable<{ x: number; y: number; z: number }>; hour: () => number }) {}
  /** a room was built: its seats in the world; `ux, uz` its x axis there (frame) */
  shown(id: string, kind: string, seats: readonly Seat[], frame: { ux: number; uz: number; oy: number }) {
    this.hidden(id); const menu = menuOf(id, kind); if (!menu) return; const own = Object.entries(FOOD_PLACES).filter(([k]) => k === id || k.startsWith(`${id}#`)).flatMap(([, l]) => l), turn = Math.atan2(frame.uz, frame.ux);
    const free = seats.filter((s) => { if (s.pose !== 'sit' || s.sitting?.table === undefined || !(s.sitting.plate || s.sitting.cup)) return false; const p = this.food.toRoom(id, s.x, s.z); return !p || !own.some((d) => Math.hypot(d.x - p[0], d.z - p[1]) < 0.62); });   // a seat with food of its own keeps it
    if (free.length) this.rooms.set(id, { id, menu, seats: free, now: new Map(), visits: new Set(), n: 0, key: '', turn, oy: frame.oy });
  }
  hidden(id: string) { if (this.rooms.delete(id)) this.food.place(id, 'guests', null); }
  update(dt: number, eye: { x: number; y: number; z: number }) {
    this.t += dt; if ((this.age += dt) < 1) return; this.age = 0; if (!this.rooms.size) return; const who = [...this.o.sitters()];
    for (const r of this.rooms.values()) {
      for (const s of r.seats) {
        const here = !r.visits.has(s.id) && who.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 0.45 && Math.abs(q.y - s.y) < 1.2), g = r.now.get(s.id);
        if (here && (!g || g.left)) r.now.set(s.id, { seat: s, course: orderFor(r.menu, s.id, ++r.n, this.o.hour()), since: this.t, left: 0, served: false });
        else if (!here && g) { if (!g.left) g.left = this.t; else if (this.t - g.left > LEFT_S || r.visits.has(s.id)) r.now.delete(s.id); }
      }
      const far = (g: Guest) => Math.hypot(g.seat.x - eye.x, g.seat.y - eye.y, g.seat.z - eye.z) - (g.served ? 1.5 : 0), near = [...r.now.values()].sort((a, b) => far(a) - far(b)); near.forEach((g, i) => { g.served = i < MOST; });   // the nearest are served; who has his plate keeps it for a step or two
      const list = near.filter((g) => g.served).sort((a, b) => (a.seat.id < b.seat.id ? -1 : 1)).flatMap((g) => setPlace(g.seat, g.course, g.left ? 2 : Math.min(2, g.course.stage + Math.floor((this.t - g.since) / STAGE_S)), (x, z) => this.food.toRoom(r.id, x, z) ?? [x, z], r.turn, r.oy)), key = list.map((p) => p.dish + p.x.toFixed(2) + p.z.toFixed(2)).join();
      if (key !== r.key) { r.key = key; this.food.place(r.id, 'guests', list.length ? list : null); }
    }
  }
  /**
   * A visit with Movement's LunchVisit: null if the seat has no room for a plate. `plate`, `cup`, `cupZ` go into its order, `told` gets its moments, `hands(v.meal)` every frame;
   * `end()` when he has gone (the empty plate stays a minute). In between the seat is his alone.
   */
  visit(id: string, seatId: string, dish: 'eggs' | 'pie' = 'eggs') {
    const r = this.rooms.get(id), s = r?.seats.find((q) => q.id === seatId); if (!r || !s?.sitting?.plate || !s.sitting.cup || r.visits.has(seatId)) return null; r.visits.add(seatId);
    const C: Course = { plate: dish === 'pie' ? PIE : EGGS, cup: COFFEE, stage: 0 }, name = `visit ${seatId}`, room = (x: number, z: number) => this.food.toRoom(id, x, z) ?? [x, z] as [number, number]; let bites = 0, sips = 0, up = false, gone = false;
    const world = setPlace(s, C, 0, (x, z) => [x, z], 0), P = world[0], K = world[1], put = () => { if (gone) return; const l = setPlace(s, C, Math.min(2, Math.floor(bites / 2)), room, r.turn, r.oy); l[1] = { ...l[1], dish: up ? 'saucer' : COFFEE[Math.min(2, sips)] }; this.food.place(id, name, l); }; put();
    const fork = this.food.hold('fork_held'), bite = this.food.hold(dish === 'pie' ? 'pie_bite' : 'egg_bite'), cups = ['cup_held', 'cup_held_half', 'cup_held_end'].map((c) => this.food.hold(c)), all: Held[] = [fork, bite, ...cups], m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), yaw = K.yaw + HANDLE, z = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    return { plate: new THREE.Vector3(P.x, P.y, P.z), cup: new THREE.Vector3(K.x, K.y + 0.043, K.z).addScaledVector(z, -0.05), cupZ: z,
      told: (k: string) => { if (k === 'mouth') { bites++; put(); } else if (k === 'sip') sips++; },
      hands: (v: MealView | null) => { const c = v?.held === 'cup'; if (c !== up) { up = c; put(); } fork.at(v ? m.compose(v.fork.p, v.fork.q, one) : null); bite.at(v?.loaded ? m : null); const n = Math.min(2, sips); cups.forEach((q, i) => q.at(v && c && i === n ? m.compose(v.cup.p, v.cup.q, one) : null)); },
      end: () => { if (gone) return; bites = 9; sips = 9; up = false; put(); gone = true; all.forEach((q) => q.dispose()); setTimeout(() => { this.food.place(id, name, null); r.visits.delete(seatId); }, LEFT_S * 1000); } };
  }
  get stats() { return [...this.rooms.values()].map((r) => ({ id: r.id, menu: r.menu, seats: r.seats.length, guests: r.now.size })); }
}
