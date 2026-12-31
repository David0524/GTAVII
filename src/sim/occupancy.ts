/**
 * Interior occupancy: the people inside a hero interior (precinct desk, ER, bank, hotel lobby, cinema...).
 *
 * Interiors lays role slots (src/interiors/spec.ts SlotOut: role staff_* / public_* / resident_*, pose, queue line +
 * order, serves, prio, hours, tag, walk, booth) at full capacity; this fills them for the time of day and shows the
 * most relevant few. Pure and deterministic: who sits where is a hash of (seed, slot, hour), so leaving and coming
 * back within the hour finds the same faces; staff are the same people for the whole shift.
 *
 * Adults only, always: every occupant gets an adult archetype; no role name may describe a child (the headless
 * test checks the hero slots for that).
 *
 * Budget (oversight, 9 Dec): Low shows 8-12 per hero (10), Medium 20, High 40, separate from the street ped budget.
 * Picked by priority (prio 1 always: desk sergeant, triage nurse, head teller, guard), then by camera relevance
 * (distance, in front of the camera counts more, a queue from its head backwards), with hysteresis so people don't
 * swap in and out as the camera moves.
 *
 * Behaviour: seated / lying / queueing / standing poses; a queue is served by the slots whose `serves` names its
 * line (the head goes up to a free window, the rest shuffle forward, a newcomer joins at the back when nobody's
 * looking); staff with `walk` make rounds (a nurse visiting the bays) and come back.
 */
import { empty } from './geom';
import type { OtherGun } from './react';
import { roomArchetype, roomFraction } from './districts';

export type OccPose = 'stand' | 'sit' | 'lie' | 'lean' | 'queue';
/** One slot in world space. yaw: FACING = (sin yaw, cos yaw), the interiors convention. */
export interface OccSlot {
  id: string; role: string; x: number; y: number; z: number; yaw: number;
  pose?: OccPose; line?: string; order?: number; serves?: string; prio?: 1 | 2 | 3; hours?: [string, string];
  tag?: string; walk?: string[]; booth?: boolean;
  /** pose 'sit': seat height above y (y is the floor at the seat; interiors 2f140621). Passed through, never added to y. */
  seat?: number;
  /** as built, WORLD heights: the seat's top, where the feet can stand, the table or counter in front (interiors 2: kit/seats.ts). `seat` and y mean different things in different rooms; this doesn't */
  sitting?: { top: number; floor: number; table?: number };
}
/** An occupant for the crowd renderer (the AgentView fields) plus what the slot says about them. yaw: sim/ped
 *  convention, forward = (-sin yaw, -cos yaw). */
export interface OccupantView {
  id: number; archetype: string; variant: number; x: number; y: number; z: number; yaw: number; speed: number; state: string;
  carry: string; interior: string; slot: string; role: string; pose: OccPose; tag: string;
  /** place in its queue now (0 = served next; -1 = not queueing) */
  order: number;
  /** inside an enclosed kiosk whose collider covers them: no collision */
  booth: boolean;
  /** seated: seat height above y (y stays the floor: the seated clip's root) */
  seat?: number;
  /** OccSlot.sitting, handed on */ sitting?: OccSlot['sitting'];
  /** just startled: an upper-body flinch for 0.6 s */ startled?: boolean;
}
export type OccTier = 'low' | 'medium' | 'high';
export const OCC_BUDGET: Record<OccTier, number> = { low: 10, medium: 20, high: 40 };

/** what a traveller holds (characters' carry ids; a suitcase id is asked of characters: the briefcase stands in) */
const TRAVELER_BAGS = ['briefcase', 'newspaper', 'briefcase', ''];
const ID_BASE = 0x40000000; // (street peds count up from 1: no clash)
/** counted in content/district_life.json `rooms` */
const NEW_ROLES = ['customer_wait', 'npc.gc_commuter', 'npc.gc_redcap', 'info_clerk', 'shoeshine', 'penn_porter', 'hotel_guest', 'banquet_guest', 'bellhop', 'vendor', 'elevator_starter'];
/** roles with no staff_/public_/resident_ prefix that are still generic people (older interiors roles) */
const GENERIC = new Set(['shopkeeper', 'barber', 'customer_chair', 'customer', 'soda_jerk', 'resident', 'clerk', 'bartender', 'waiter', 'cook', 'patron', 'diner',
  // the Madison Square slice (interiors' madison.ts): the Toy Center lobby's guard and its passing buyers / commuters,
  // the cigar store's browsers at the magazine rack
  'guard', 'commuter', 'browser', 'buyer', 'visitor',
  // Penn concourse (interiors' M09 slots): travellers on the benches and in the LIRR line, the ticket clerks serving it
  'traveler', 'ticket_clerk', 'sleeper',
  // the ordinary shops, lobbies and halls (interiors 42e2ead2): who works there...
  'counterman', 'beautician', 'waitress', 'desk_clerk', 'salesman', 'cashier', 'concession', 'cobbler', 'tailor', 'attendant', 'rack_man',
  'cigar_stand', 'doorman', 'starter', 'dispatcher', 'mechanic', 'priest', 'speaker', 'trainer',
  // ...and who comes in (named people, nick_desk, eleni_desk, augustus_kitt, stay out: story characters)
  'customer_counter', 'customer_booth', 'parishioner', 'moviegoer', 'pool_player', 'member', 'guest_lounge', 'boxer', 'lobby_wait',
  // betting parlour, subway booth, garment shop, stoops and roofs (interiors 9d8b0f4c). (bondsman and the carmen_ slots: story characters)
  'mutuel_clerk', 'token_clerk', 'lobby_desk', 'cutter', 'receiving_clerk', 'bettor', 'resident_stoop', 'waiting', 'messenger', 'pigeon_keeper', 'sunbather',
  // the Feld loft's sewing floor (interiors 0eb50053): some 20 of 23 machines worked, a presser beside the cutter
  'garment_worker', 'presser',
  // Grand Central, Penn, the barber shops, the Pennsylvania's ballroom, the tower on Fifth (interiors 2, c56d2d61c): hours and
  // numbers are narrative's (districts.ts)
  ...NEW_ROLES]);
/** generic roles that are the public (filled by the hour), not staff (always there on shift) */
const GENERIC_PUBLIC = /customer|patron|diner|commuter|browser|buyer|visitor|traveler|sleeper|parishioner|moviegoer|pool_player|member|guest_lounge|boxer|lobby_wait|bettor|resident_stoop|waiting|messenger|pigeon_keeper|sunbather|garment_worker|hotel_guest|banquet_guest/; // (sewing machine operators: counted by the budget, a few machines empty)
/** never people: vehicles, the ambulance at the kerb (gameplay/sim traffic places those) */
const NOT_PEOPLE = /^(vehicle_|ambulance)/;
/** words that would describe a child: such a role is never filled (adults only) */
export const CHILD_WORDS = /child|kid|baby|infant|toddler|boy\b|girl\b|teen|minor|pupil|schoolchild/i;

function hash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x85ebca6b, 0xc2b2ae35) ^ Math.imul(b + 0x27d4eb2f, 0x165667b1);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return h >>> 0;
}
function strHash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
const u01 = (h: number) => (h % 100000) / 100000;
const hhmm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
/** Opening hours for roles the slot gives none: a cinema's house staff work its showings; the round-the-clock places
 *  (precinct, ER, hotel desk) are staffed all night. */
const DEFAULT_HOURS: [RegExp, [string, string]][] = [
  [/^(staff_)?(cashier|concession|usher|projectionist|moviegoer)$/, ['12:00', '01:00']],
  [/^(beautician|salesman|cobbler|tailor)$/, ['08:00', '19:00']],
  [/^(starter|cigar_stand|lobby_wait|mechanic)$/, ['07:00', '19:00']],
  [/^(trainer|boxer)$/, ['10:00', '21:00']],
  [/^(rack_man|pool_player)$/, ['11:00', '03:00']],
  [/^(priest|parishioner)$/, ['06:30', '20:00']],
  [/^(cutter|receiving_clerk)$/, ['08:00', '18:00']],
  [/^(garment_worker|presser)$/, ['08:00', '17:30']],
  [/^(lobby_desk|messenger)$/, ['07:00', '19:00']],
  [/^(bettor|mutuel_clerk|resident_stoop)$/, ['10:00', '23:00']],
  [/^pigeon_keeper$/, ['06:00', '10:00']],
  [/^sunbather$/, ['11:00', '16:00']], // (and never in the rain: `wet`)
  [/^(speaker|member)$/, ['18:30', '22:00']], // (the local's evening meeting)
];
export const hoursOf = (s: OccSlot): [string, string] | undefined => s.hours ?? DEFAULT_HOURS.find(([re]) => re.test(s.role))?.[1];
export function inHours(hours: [string, string] | undefined, minute: number): boolean {
  if (!hours) return true;
  const a = hhmm(hours[0]), b = hhmm(hours[1]), m = ((minute % 1440) + 1440) % 1440;
  return a <= b ? m >= a && m < b : m >= a || m < b;
}
/** Who fills a slot: a generic person (staff/public/resident/older generic roles), or nobody (story characters,
 *  vehicles, anything that would be a child). */
export function isPersonRole(role: string): boolean {
  if (NOT_PEOPLE.test(role) || CHILD_WORDS.test(role)) return false;
  return /^(staff_|public_)/.test(role) || GENERIC_RESIDENT.test(role) || GENERIC.has(role);
}
/** Unnamed residents (lobby sitters, tenants) are generic people; `resident_<name>` (resident_carmen, resident_nick,
 *  resident_odessa...) is a story character: never a stand-in body, only a schedule (residentSlot). */
export const GENERIC_RESIDENT = /^resident(_lobby|_guest|_tenant)?$/;
/**
 * Where a named resident is at this minute, from their slots' hours (sofa evenings, bed at night, kitchen mornings):
 * the slot whose hours hold it (the latest-starting one where two overlap: up and in the kitchen at 06:45, not still
 * in bed), or null when they're out. Narrative / characters place the real character there.
 */
export function residentSlot(slots: readonly OccSlot[], role: string, minute: number): OccSlot | null {
  let best: OccSlot | null = null, bestStart = -1;
  const m = ((minute % 1440) + 1440) % 1440;
  for (const s of slots) {
    if (s.role !== role || !inHours(s.hours, minute)) continue;
    const a = s.hours ? hhmm(s.hours[0]) : 0, since = (m - a + 1440) % 1440; // (how long this window has been open)
    const score = 1440 - since;
    if (score > bestStart) { bestStart = score; best = s; }
  }
  return best;
}
const isStaff = (role: string) => /^staff_/.test(role) || GENERIC_RESIDENT.test(role) || (GENERIC.has(role) && !GENERIC_PUBLIC.test(role));

/**
 * How full a public role is at this hour (0..1). weekday: 0 = Sunday ... 5 = Friday (payday). The shapes:
 * Public roles fill 40-70% at their peak (interiors: every slot full reads as capacity, not use). ER waiting 65% in
 * the evening, 30% at 4 am; the bank queue 55% at lunch and 70% on a Friday (payday), 30% otherwise; the precinct busiest
 * at night; the cinema by its showings; bars in the evening.
 */
export function fillFraction(role: string, minute: number, weekday: number, interior?: string): number {
  const h = (((minute % 1440) + 1440) % 1440) / 60, night = h >= 20 || h < 4;
  if (NEW_ROLES.includes(role) || (role === 'commuter' && interior === 'interior.penn_station_concourse')) { const f = roomFraction(role, minute, weekday, interior); if (f !== undefined) return f; }
  switch (role) {
    case 'public_patient_waiting': return h < 6 ? 0.3 : h < 12 ? 0.4 : h < 18 ? 0.5 : h < 24 ? 0.65 : 0.4; // (evenings: the peak, never every chair)
    case 'public_patient_bed': return 0.65;
    case 'public_relative': return h >= 7 && h < 23 ? 0.6 : 0.15; // (only beside an occupied bed; see below)
    case 'public_customer_queue': { const f = h >= 11.5 && h < 14 ? 0.55 : 0.3; return Math.min(0.7, f * (weekday === 5 ? 1.27 : 1)); } // (payday lunch: 70% of the line, the rest of the week 30-55%; interiors: a full line reads as capacity)
    case 'public_customer_desk': return h >= 11.5 && h < 14 ? 0.6 : 0.4;
    case 'public_queue': return night ? 0.55 : 0.3;
    case 'public_complainant': return night ? 0.55 : 0.3;
    case 'public_detainee': return night ? 0.55 : 0.3;
    case 'public_guest_lobby': return h >= 7 && h < 23 ? 0.4 : 0.1;
    case 'public_bar': return h >= 20 || h < 1 ? 0.7 : h >= 17 || h < 2 ? 0.55 : h >= 11 ? 0.25 : 0.05;
    // the Madison slice's small rooms (oversight): 0-2 at the telegraph counter (3 slots), 1-2 at the cigar store's rack,
    // 0-3 buyers through the Toy Center lobby (4 slots), busiest at lunch
    case 'customer': return h >= 11.5 && h < 14 ? 0.5 : h >= 9 && h < 18 ? 0.35 : 0.2;
    case 'browser': return h >= 11.5 && h < 14 || h >= 16.5 && h < 19 ? 0.75 : 0.55;
    case 'commuter': case 'buyer': case 'visitor': return h >= 11.5 && h < 14 ? 0.5 : h >= 9 && h < 18 ? 0.35 : 0.1;
    // Penn's waiting room by the hour: rush hours busy, late night a few seated and sleeping (22:40 in M09), never empty
    case 'traveler': return h >= 7 && h < 9.5 || h >= 16.5 && h < 19 ? 0.65 : h >= 6 && h < 22 ? 0.45 : 0.3;
    case 'sleeper': return 1; // (Penn's waiting-row benches, the slot's own hours 23:00-05:30: oversight's brief has them there every night)
    case 'public_audience': return h >= 19 ? 0.35 : h >= 17 ? 0.2 : h >= 13 ? 0.12 : h < 1 ? 0.15 : 0;
    case 'customer_counter': return h >= 11.5 && h < 14 ? 0.65 : h >= 7 && h < 9.5 || h >= 17 && h < 23 ? 0.5 : h >= 6 ? 0.3 : 0.12;
    case 'customer_booth': return h >= 11.5 && h < 14 || h >= 18 && h < 21 ? 0.6 : h >= 7 ? 0.35 : 0.1;
    case 'pool_player': return h >= 19 || h < 1 ? 0.55 : h >= 15 ? 0.4 : 0.2;
    case 'boxer': return h >= 16 ? 0.7 : 0.4;
    case 'member': return 0.65;
    case 'parishioner': return weekday === 0 && h >= 8 && h < 12.5 ? 0.7 : 0.12; // (Sunday Mass; otherwise one or two in the pews)
    case 'pigeon_keeper': return 0.7;
    case 'resident_stoop': return h >= 17 ? 0.6 : 0.35;
    case 'moviegoer': return h >= 19 ? 0.4 : 0.2;
    case 'garment_worker': return 0.87; // (piecework: nearly every machine, the shift's own hours)
    case 'guest_lounge': return h >= 7 && h < 23 ? 0.4 : 0.1;
    default: return 0.4;
  }
}
/** Adult archetype for a role: uniformed police roles wear the beat cop's uniform; everyone else gets an
 *  occupant archetype the crowd renderer can give its own templates ('npc.occupant.<role>'), general clothes until it does. */
export function archetypeFor(role: string): string {
  if (NEW_ROLES.includes(role)) return roomArchetype(role) ?? `npc.occupant.${role}`;
  if (role === 'traveler') return 'npc.commuter'; // (interiors: the commuter with luggage)
  if (role === 'sleeper') return 'npc.loiterer'; // (stretched out on a bench overnight: the worn street clothes)
  if (/^staff_(desk_sergeant|officer_desk|holding_guard|property_clerk)$/.test(role)) return 'npc.beat_cop';
  return `npc.occupant.${role}`;
}

interface Person {
  id: number; slot: OccSlot; variant: number; x: number; y: number; z: number; yaw: number; speed: number; state: string;
  /** walking somewhere: target, then what to do there */
  tx?: number; tz?: number; ty?: number; next?: 'home' | 'dwell' | 'served' | 'slot' | 'out'; dwell: number;
  /** a point to pass first (out of the line sideways, before walking along it) */
  via?: [number, number];
  /** queue: the order place they're at now (shuffles down as the head is served); -1 = at a window */
  order: number; window?: string; shown: boolean; leaveWhenHidden: boolean;
  /** a scare (a shot, a gun, a punch): its beat, when it ends, what it's from; running for the door */
  scare: '' | 'flinch' | 'down' | 'up' | 'hit' | 'stare' | 'back' | 'help'; scareT: number; sx: number; sz: number; run: boolean; startT: number; nerve: number; /** went up to two who were fighting: not again before this */ helpT: number;
}
interface Line { id: string; places: OccSlot[]; servers: OccSlot[]; t: number; busy: Map<string, number>; target: number }
interface Hero { id: string; exits: { x: number; z: number }[]; slots: OccSlot[]; byId: Map<string, OccSlot>; people: Map<string, Person>; lines: Map<string, Line>; hourKey: number; /** nobody new, and the lines stand still, until then */ quietT: number; /** a fight in here: blows in the last while, when the last one landed, who has called for help */ blows: number; blowT: number; called: boolean; /** what they say (narrative's indoor_fear): the last trouble, who has spoken, when the next one may, when somebody says it's over */ fear: '' | 'gun' | 'fight'; fearT: number; said: number[]; sayT: number; afterT: number; tx: number; tz: number; ty: number }

/** the kind of room by who works in it, as narrative's lines are sorted; '' where none of them fits (a home, a ward, a station house): there it's gasps and shouts only */
const ROOM_OF: [RegExp, string][] = [[/bartender|barmaid|hatcheck|public_bar|pool/, 'bar'], [/counterman|cook|waiter|waitress|soda|lunch|diner/, 'diner'], [/teller|barber|shop|grocer|pawn|salesm|customer|store/, 'shop'], [/desk_clerk|bellhop|elevator|doorman|usher|secretary|receptionist|ticket|token|redcap|resident_lobby|guest_lobby/, 'lobby']];
const NO_ROOM = /doctor|nurse|patient|detainee|sergeant|detective/;

export class InteriorOccupancy {
  private heroes = new Map<string, Hero>();
  private t = 0;
  tier: OccTier = 'low';
  /** it's raining: nobody sunbathes */
  wet = false;
  readonly views: OccupantView[] = [];
  constructor(private seed: number) {}

  /** A hero's rooms streamed in (world-space slots; exits = its street doors, on the floor just inside). Calling again
   *  with the same id replaces its slots. */
  show(interior: string, slots: OccSlot[], exits: { x: number; z: number }[] = []) {
    const byId = new Map(slots.map((s) => [s.id, s]));
    const lines = new Map<string, Line>();
    for (const s of slots) if (s.line) { const L: Line = lines.get(s.line) ?? { id: s.line, places: [], servers: [], t: 0, busy: new Map(), target: 0 }; L.places.push(s); lines.set(s.line, L); }
    for (const L of lines.values()) { L.places.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); L.servers = slots.filter((s) => s.serves === L.id); }
    this.heroes.set(interior, { id: interior, exits, slots, byId, people: new Map(), lines, hourKey: -1, quietT: -1, blows: 0, blowT: -1e9, called: false, fear: '', fearT: -1e9, said: [], sayT: 0, afterT: Infinity, tx: 0, tz: 0, ty: 0 });
  }
  /** A named resident's slot now (see residentSlot), in the hero's world-space slots; null if not shown or out. */
  residentAt(interior: string, role: string, minute: number): OccSlot | null { const H = this.heroes.get(interior); return H ? residentSlot(H.slots, role, minute) : null; }
  // ------------------------------------------------------------------ people react (react.ts is the street's half)
  /** someone ran out of a street door (x, z), away from (fx, fz) */
  onFled: ((x: number, z: number, fx: number, fz: number, archetype: string) => void) | null = null;
  /** `pedReacts` for audio and narrative */
  onReact: ((id: number, act: string, cause: string, x: number, z: number, archetype: string) => void) | null = null;
  private gun = { drawn: false, aiming: false, yaw: 0 };
  /** one of them says a line of narrative's content/barks/indoor_fear.json: context '<room>.<gun|fight|after>', who staff | guest */
  onSay: ((id: number, context: string, who: 'staff' | 'guest', x: number, z: number, archetype: string) => void) | null = null;
  /** trouble in here: at most two speak about it, more than a second apart, and one when it's long over */
  private trouble(H: Hero, k: 'gun' | 'fight', x: number, z: number, y: number) {
    if (this.t - H.fearT > 25 || (k === 'gun' && H.fear === 'fight')) { H.said.length = 0; H.sayT = this.t + 0.7 + 0.8 * u01(hash(Math.floor(this.t * 10), 71)); }
    H.fear = k; H.fearT = this.t; H.tx = x; H.tz = z; H.ty = y; H.afterT = this.t + (k === 'gun' ? 16 : 8) + 14 * u01(hash(Math.floor(this.t * 10), 73));
  }
  private roomAt(H: Hero, p: Person): string {
    let best = '', bd = 15; for (const s of H.slots) { const d = Math.hypot(s.x - p.x, s.z - p.z) + 3 * Math.abs(s.y - p.y); if (d >= bd) continue; if (NO_ROOM.test(s.role)) return ''; for (const [re, r] of ROOM_OF) if (re.test(s.role)) { bd = d; best = r; break; } } return best;
  }
  private speak(H: Hero) {
    const over = this.t > H.afterT; if (!H.fear || (over ? false : H.said.length >= 2 || this.t < H.sayT)) return;
    const wantStaff = H.said.length ? H.said[0] < 0 : u01(hash(Math.floor(this.t), 79)) < 0.5; let best: Person | null = null, bs = Infinity, room = '';
    for (const p of H.people.values()) {
      if (!p.shown || p.run || p.scare === 'flinch' || p.scare === 'hit' || p.slot.pose === 'lie' || H.said.some((q) => Math.abs(q) === p.id)) continue;
      const d = Math.hypot(p.x - H.tx, p.z - H.tz); if (d > 16 || Math.abs(p.y - H.ty) > 2.5) continue;
      const sc = d + (isStaff(p.slot.role) === wantStaff ? 0 : 20); if (sc >= bs) continue; const r = this.roomAt(H, p); if (r) { bs = sc; best = p; room = r; }
    }
    if (best) { const st = isStaff(best.slot.role); H.said.push(st ? best.id : -best.id); this.onSay?.(best.id, `${room}.${over ? 'after' : H.fear}`, st ? 'staff' : 'guest', best.x, best.z, archetypeFor(best.slot.role)); }
    H.sayT = this.t + 1.6 + 1.6 * u01(hash(Math.floor(this.t * 10), 83)); if (over) { H.fear = ''; H.afterT = Infinity; }
  }
  readonly reacted = { flinched: 0, ran: 0, hid: 0, froze: 0, hit: 0, stared: 0, helped: 0, called: 0 };
  /** guns in other people's hands (react.ts keeps the list) */
  others: ReadonlyMap<string, OtherGun> | null = null;
  /** is (x, z) in one of the rooms shown: within reach of someone's place there, on that floor? */
  inside(x: number, z: number, y?: number): boolean {
    for (const H of this.heroes.values()) for (const s of H.slots) if (Math.hypot(s.x - x, s.z - z) < 5 && (y === undefined || Math.abs(s.y - y) < 2.5)) return true;
    return false;
  }
  private fright(p: Person, scare: Person['scare'], secs: number, x: number, z: number) { p.scare = scare; p.scareT = this.t + secs; p.sx = x; p.sz = z; p.speed = 0; if (scare !== 'back') p.via = undefined; }
  private face(p: Person) { p.yaw = Math.atan2(-(p.sx - p.x), -(p.sz - p.z)); }
  /** A shot at (x, z): everyone in the building who hears it starts, then hides, freezes or runs for the street. */
  shot(x: number, z: number, y: number | undefined, inside: boolean) {
    for (const H of this.heroes.values()) {
      let heard = false, screams = 0;
      for (const p of H.people.values()) {
        const d = Math.hypot(p.x - x, p.z - z) + (y === undefined ? 0 : Math.abs(p.y - y) * 2); if (d > (inside ? 60 : 30)) continue;
        heard = true; if (this.t - p.startT > 0.8) { p.startT = this.t; this.reacted.flinched++; }
        if (p.slot.pose === 'lie') continue;
        if (p.run) continue;
        if (p.scare === 'down' || p.scare === 'up') { p.scareT += 4; continue; }
        if (p.nerve < 0.45 && screams < 2 && p.shown && d < 25) { screams++; this.onReact?.(p.id, 'scream', 'shot', p.x, p.z, archetypeFor(p.slot.role)); }
        this.fright(p, inside ? 'flinch' : 'stare', inside ? 0.35 + 0.4 * u01(hash(p.variant, Math.floor(this.t * 5))) : 2 + 3 * p.nerve, x, z);
      }
      if (heard && inside) { H.quietT = this.t + 100; let hy = y; if (hy === undefined) for (const p of H.people.values()) if (Math.hypot(p.x - x, p.z - z) < 8) { hy = p.y; break; } if (hy !== undefined) this.trouble(H, 'gun', x, z, hy); }
    }
  }
  /** One of them was hit by someone at (x, z). */
  punch(id: number, x: number, z: number): boolean {
    for (const H of this.heroes.values()) for (const p of H.people.values()) if (p.id === id) {
      this.reacted.hit++; p.startT = this.t; this.fright(p, 'hit', 2.2, x, z); this.face(p); H.quietT = Math.max(H.quietT, this.t + 40);
      this.onReact?.(p.id, p.nerve > 0.5 ? 'shout' : 'gasp', 'punch', p.x, p.z, archetypeFor(p.slot.role));
      this.fight(x, z, p.y, p.x, p.z, p.id);
      return true;
    }
    return false;
  }
  /**
   * A blow landed: (x, z) is where one of the two stands, (x2, z2) the other. Everyone near looks up; the timid ones close by
   * get out of the way or out of the door, more of them with every blow; the steadiest one standing goes up to the two and
   * talks; whoever runs the place calls for help at the second blow.
   */
  fight(x: number, z: number, y: number | undefined, x2 = x, z2 = z, victim = -1) {
    const mx = (x + x2) / 2, mz = (z + z2) / 2;
    for (const H of this.heroes.values()) {
      let near = false, shouted = false, help: Person | null = null, hb = 0.55, staff: Person | null = null, sd = 25;
      for (const q of H.people.values()) {
        const d = Math.hypot(q.x - mx, q.z - mz); if (q.id === victim || d > 25 || (y !== undefined && Math.abs(q.y - y) > 2)) continue;
        near = true; if (q.slot.pose === 'lie' || q.run || q.leaveWhenHidden) continue;
        if (isStaff(q.slot.role) && d < sd && q.scare !== 'down' && q.scare !== 'up') { sd = d; staff = q; }
        if (d > 12) continue;
        if (d < 5) q.startT = this.t;
        if (q.scare === 'stare') { q.scareT = Math.max(q.scareT, this.t + 2 + 2 * q.nerve); q.sx = mx; q.sz = mz; }
        else if (q.scare) continue;
        else { this.reacted.stared++; this.fright(q, 'stare', 3 + 5 * q.nerve, mx, mz); if (!shouted && q.nerve > 0.5 && this.t - H.blowT > 4) { shouted = true; this.onReact?.(q.id, 'shout', 'punch', q.x, q.z, archetypeFor(q.slot.role)); } }
        // too close: those with little nerve go, the first blow frightens the few, the fourth all but the bold
        if (d < 6 && q.nerve < 0.15 + 0.12 * Math.min(4, H.blows) && !isStaff(q.slot.role) && this.exitFrom(H, q, mx, mz)) { this.reacted.ran++; q.scare = ''; q.sx = mx; q.sz = mz; this.leave(H, q); q.run = true; continue; }
        if (d > 1.6 && d < 7 && q.slot.pose !== 'sit' && !q.slot.booth && !(isStaff(q.slot.role) && q.slot.serves) && this.t > q.helpT && q.nerve > hb) { hb = q.nerve; help = q; }
      }
      if (!near) continue; { let fy = y; if (fy === undefined) for (const q of H.people.values()) if (Math.hypot(q.x - mx, q.z - mz) < 8) { fy = q.y; break; } if (fy !== undefined && H.fear !== 'gun') this.trouble(H, 'fight', mx, mz, fy); }
      H.blows = this.t - H.blowT > 25 ? 1 : H.blows + 1; if (H.blows === 1) H.called = false; H.blowT = this.t; H.quietT = Math.max(H.quietT, this.t + 40);
      const h = help as Person | null, s = staff as Person | null;
      if (h && ![...H.people.values()].some((q) => q.scare === 'help')) {
        const d = Math.hypot(h.x - mx, h.z - mz), k = 1.25 / d; h.helpT = this.t + 40; this.reacted.helped++;
        this.fright(h, 'help', d / 1.4 + 6, mx, mz); h.tx = mx + (h.x - mx) * k; h.tz = mz + (h.z - mz) * k; h.ty = h.y; h.next = undefined;
      }
      if (s && H.blows >= 2 && !H.called) { H.called = true; this.reacted.called++; this.onReact?.(s.id, 'callHelp', 'punch', s.x, s.z, archetypeFor(s.slot.role)); }
    }
  }
  /** is there a street door to run to that isn't past the trouble? */
  private exitFrom(H: Hero, p: Person, x: number, z: number): boolean { return H.exits.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 22 && Math.hypot(e.x - x, e.z - z) > 3); }
  setGun(drawn: boolean, aiming: boolean, yaw?: number) { this.gun.drawn = drawn; this.gun.aiming = aiming; if (Number.isFinite(yaw)) this.gun.yaw = yaw!; }
  private gunStep(H: Hero, gun: { aiming: boolean; yaw: number }, cam: { x: number; y?: number; z: number } | null) {
    if (!cam) return; const fx = -Math.sin(gun.yaw), fz = -Math.cos(gun.yaw);
    for (const p of H.people.values()) {
      if (p.run || p.slot.pose === 'lie' || (cam.y !== undefined && Math.abs(cam.y - p.y) > 3.5)) continue;
      const dx = p.x - cam.x, dz = p.z - cam.z, d = Math.hypot(dx, dz); if (d > 16 || d < 0.2) continue;
      const aimed = gun.aiming && (dx * fx + dz * fz) / d > (d < 4 ? 0.9 : 0.98);
      if (aimed && p.scare === 'up') { p.scareT = Math.max(p.scareT, this.t + 1.5); continue; }
      if (p.scare) continue;
      const sees = (Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / d > 0; if (!aimed && !sees) continue;
      if (H.quietT < this.t + 40) H.quietT = this.t + 60;
      this.trouble(H, 'gun', cam.x, cam.z, p.y); p.startT = this.t; this.reacted.froze++; this.fright(p, 'up', aimed ? 3 : 1.5 + 2 * u01(hash(p.variant, 31)), cam.x, cam.z); this.face(p); this.onReact?.(p.id, 'gasp', 'gun', p.x, p.z, archetypeFor(p.slot.role));
    }
  }
  /** True while they're busy being scared (no rounds, no queue). */
  private scared(H: Hero, p: Person, dt: number): boolean {
    p.speed = 0;
    if (this.t < p.scareT) {
      if (p.scare === 'help') { // up to the two of them, a hand out, and talks
        const dx = (p.tx ?? p.x) - p.x, dz = (p.tz ?? p.z) - p.z, d = Math.hypot(dx, dz);
        if (d > 0.08) { const st = Math.min(d, 1.4 * dt); p.x += dx / d * st; p.z += dz / d * st; p.yaw = Math.atan2(-dx, -dz); p.speed = 1.4; p.state = 'walk'; }
        else { p.tx = p.tz = undefined; this.face(p); p.state = 'act:argue'; }
        return true;
      }
      if (p.scare === 'flinch') p.state = 'act:flinch';
      else if (p.scare === 'down') p.state = 'act:cower';
      else if (p.scare === 'up') { p.state = 'act:hands_up'; this.face(p); }
      else if (p.scare === 'hit') p.state = p.scareT - this.t > 1.7 ? 'act:hit' : 'act:hold_face';
      else { p.state = p.slot.pose === 'sit' ? poseState(p.slot) : 'act:stare'; if (p.slot.pose !== 'sit') this.face(p); }
      return true;
    }
    const was = p.scare; p.scare = '';
    if (was === 'help') p.tx = p.tz = undefined;
    if (was === 'stare' || was === 'help') { this.back(p); return false; }
    const near = this.exitFrom(H, p, p.sx, p.sz), staff = isStaff(p.slot.role);
    // whoever runs the place gets down behind it; the rest make for the street if there's a door near and the gun isn't in it
    if (was !== 'down' && was !== 'hit' && (staff || !near || (p.nerve < 0.35 && Math.hypot(p.x - p.sx, p.z - p.sz) > 3))) { this.reacted.hid++; this.fright(p, 'down', (staff ? 14 : 8) + 14 * u01(hash(p.variant, 41)), p.sx, p.sz); return true; }
    if (near && (!staff || was === 'hit')) { this.reacted.ran++; this.leave(H, p); p.run = true; return false; }
    this.back(p); void dt; return false;
  }
  /** back to what they were at */
  private back(p: Person) {
    p.state = p.order >= 0 ? 'queue' : poseState(p.slot);
    if (p.tx === undefined && p.order < 0 && !p.window) { p.yaw = p.slot.yaw + Math.PI; p.tx = p.slot.x; p.tz = p.slot.z; p.ty = p.slot.y; p.next = 'home'; }
  }
  /** Its rooms streamed out: everyone inside goes. */
  hide(interior: string) { this.heroes.delete(interior); }
  shown(): string[] { return [...this.heroes.keys()]; }

  /**
   * Advance and refill. minute = clock minute of the day (may exceed 1440: day count from it), weekday 0 = Sunday.
   * cam: viewer position and forward (x, z), for relevance and for keeping swaps out of sight.
   */
  update(dt: number, minute: number, weekday: number, cam: { x: number; y?: number; z: number; dx?: number; dz?: number } | null) {
    this.t += dt;
    empty(this.views);
    for (const H of this.heroes.values()) {
      const hourKey = Math.floor(minute / 60);
      if (hourKey !== H.hourKey && this.t > H.quietT) { H.hourKey = hourKey; this.refill(H, minute, weekday, cam); }
      if (this.t > H.quietT) this.stepLines(H, dt, cam);
      if (this.gun.drawn) this.gunStep(H, this.gun, cam);
      if (this.others) for (const o of this.others.values()) this.gunStep(H, o, o);
      for (const p of H.people.values()) if (!p.scare || !this.scared(H, p, dt)) this.move(H, p, dt, cam);
      this.pick(H, cam); if (H.fear) this.speak(H);
      for (const p of H.people.values()) if (p.shown) {
        const s = p.slot;
        this.views.push({ id: p.id, archetype: archetypeFor(s.role), variant: p.variant, x: p.x, y: p.y, z: p.z, yaw: p.yaw, speed: p.speed, state: p.state, carry: s.role === 'traveler' ? TRAVELER_BAGS[strHash(s.id) % TRAVELER_BAGS.length] : '',
          interior: H.id, slot: s.id, role: s.role, pose: s.pose ?? 'stand', tag: s.tag ?? '', booth: !!s.booth, order: p.order, seat: s.seat, sitting: s.sitting, startled: this.t - p.startT < 0.6 });
      }
    }
  }

  /** Who is there this hour (deterministic). People who are on screen and would change stay until out of sight. */
  private refill(H: Hero, minute: number, weekday: number, cam: { x: number; z: number; dx?: number; dz?: number } | null) {
    const hourKey = Math.floor(minute / 60), day = Math.floor(minute / 1440), h = (((minute % 1440) + 1440) % 1440) / 60;
    const shift = day * 3 + Math.floor(((h + 2) % 24) / 8); // 06-14, 14-22, 22-06
    const want = new Map<string, number>(); // slot id -> variant
    const sh = (s: OccSlot) => strHash(s.id) ^ this.seed;
    // staff and generic people first (servers decide whether a line is open)
    for (const s of H.slots) {
      if (!isPersonRole(s.role) || s.line) continue;
      if (!inHours(hoursOf(s), minute) || (this.wet && s.role === 'sunbather')) continue;
      if (isStaff(s.role) && NEW_ROLES.includes(s.role) && u01(hash(sh(s), shift + 7)) >= fillFraction(s.role, minute, weekday, H.id)) continue; // (as many windows open, porters about, as the hour wants)
      if (isStaff(s.role)) { want.set(s.id, hash(sh(s), shift) & 0xffffff); continue; }
      if (s.role === 'public_relative') continue; // (after the beds)
      if (u01(hash(sh(s), hourKey * 7 + 1)) < fillFraction(s.role, minute, weekday, H.id)) want.set(s.id, hash(sh(s), hourKey) & 0xffffff);
    }
    // relatives stand beside occupied beds only (relative k is laid beside bed k)
    for (const s of H.slots) if (s.role === 'public_relative' && inHours(hoursOf(s), minute)) {
      const k = s.id.slice(s.id.lastIndexOf(':') + 1), bed = s.id.replace(/public_relative:\d+$/, `public_patient_bed:${k}`);
      if ((!H.byId.has(bed) || want.has(bed)) && u01(hash(sh(s), hourKey * 7 + 1)) < fillFraction(s.role, minute, weekday, H.id)) want.set(s.id, hash(sh(s), hourKey) & 0xffffff);
    }
    // two slots on one spot (8 rooming houses have the stoop's on the desk clerk's): one person, whoever works there first
    { const kept: OccSlot[] = [];
      for (const staff of [true, false]) for (const s of H.slots) { if (!want.has(s.id) || isStaff(s.role) !== staff) continue;
        if (kept.some((q) => Math.abs(q.y - s.y) < 1 && Math.hypot(q.x - s.x, q.z - s.z) < 0.35)) want.delete(s.id); else kept.push(s); } }
    // queues keep their own people across the hour (they move up and get served): the hour sets how long the line
    // should be, newcomers join at the back out of sight; a line with no server on duty empties
    for (const L of H.lines.values()) {
      const open = L.servers.length === 0 || L.servers.some((s) => want.has(s.id));
      const places = L.places.filter((s) => isPersonRole(s.role) && inHours(hoursOf(s), minute));
      const f = fillFraction(places[0]?.role ?? '', minute, weekday) * (0.75 + 0.5 * u01(hash(strHash(L.id) ^ this.seed, hourKey)));
      L.target = open ? Math.min(places.length, Math.round(places.length * f)) : 0;
      const inLine = [...H.people.values()].filter((p) => p.slot.line === L.id);
      if (!open) { for (const p of inLine) p.leaveWhenHidden = true; continue; }
      if (!inLine.length) for (let i = 0; i < L.target; i++) H.people.set(places[i].id, this.person(places[i], hash(sh(places[i]), hourKey) & 0xffffff));
    }
    // apply: newcomers appear; the departed leave (at once if nobody can see, otherwise when out of sight)
    for (const [sid, p] of H.people) if (!p.slot.line && (!want.has(sid) || want.get(sid) !== p.variant)) {
      if (p.shown && cam && visible(p, cam)) p.leaveWhenHidden = true; else H.people.delete(sid);
    }
    for (const [sid, variant] of want) {
      const old = H.people.get(sid);
      if (old && (old.variant === variant || old.leaveWhenHidden)) { if (old.variant === variant) old.leaveWhenHidden = false; continue; }
      const s = H.byId.get(sid)!;
      H.people.set(sid, this.person(s, variant));
    }
  }
  private person(s: OccSlot, variant: number): Person {
    const p: Person = { id: ID_BASE + (strHash(s.id) % 0x3fffffff), slot: s, variant, x: s.x, y: s.y, z: s.z, yaw: s.yaw + Math.PI, speed: 0, state: poseState(s), dwell: 10 + 25 * u01(hash(variant, 3)), order: s.order ?? -1, shown: false, leaveWhenHidden: false, scare: '', scareT: 0, sx: 0, sz: 0, run: false, helpT: -1e9, startT: -1e9, nerve: u01(hash(variant, 17)) };
    return p;
  }

  /** Done here and in view: out through the nearest street door (gone at it), or, with none known, stay until
   *  nobody's looking. */
  private leave(H: Hero, p: Person) {
    p.window = undefined; p.order = -1; p.leaveWhenHidden = true; p.state = 'idle'; p.speed = 0;
    const ex = H.exits.reduce<{ x: number; z: number } | null>((b, e) => (!b || Math.hypot(e.x - p.x, e.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? e : b), null);
    if (ex) { p.tx = ex.x; p.tz = ex.z; p.ty = p.y; p.next = 'out'; }
  }
  /** Queues: every so often a window frees up; the head goes to it, everyone shuffles one place forward, and a
   *  newcomer may join at the back (only where nobody's looking). */
  private stepLines(H: Hero, dt: number, cam: { x: number; z: number; dx?: number; dz?: number } | null) {
    for (const L of H.lines.values()) {
      const servers = L.servers.filter((s) => H.people.has(s.id));
      if (!servers.length) continue;
      // customers done at a window go (out of sight) and free it
      for (const [w, until] of L.busy) if (this.t > until) {
        L.busy.delete(w); L.t = Math.min(L.t, 1.5); // (the line moves up as they go)
        for (const [sid, p] of H.people) if (p.window === w) { if (cam && p.shown && visible(p, cam)) this.leave(H, p); else H.people.delete(sid); }
      }
      L.t -= dt;
      if (L.t > 0) continue;
      const head0 = [...H.people.values()].find((p) => p.slot.line === L.id && p.order === 0);
      const free = servers.filter((s) => !L.busy.has(s.id)).sort((a, b) => (head0 ? Math.hypot(a.x - head0.x, a.z - head0.z) - Math.hypot(b.x - head0.x, b.z - head0.z) : 0))[0]; // (the nearest window that's free)
      L.t = (25 + 40 * u01(hash(strHash(L.id), Math.floor(this.t)))) / Math.max(1, servers.length * 0.6);
      if (!free) continue;
      const inLine = [...H.people.values()].filter((p) => p.slot.line === L.id && p.order >= 0 && !p.leaveWhenHidden && !p.window).sort((a, b) => a.order - b.order);
      if (!inLine.length || inLine.some((p) => p.tx !== undefined)) continue;
      const atDesk = [...H.people.values()].some((p) => p.slot.line === L.id && p.window && p.order === 0);
      if (atDesk) continue;
      if (inLine[0].order !== 0) { for (const p of inLine) { const to = L.places[p.order - 1]; if (to) { p.order--; p.tx = to.x; p.tz = to.z; p.ty = to.y; p.next = 'slot'; } } continue; } // (a gap at the front: close it up)
      const head = inLine[0], fx = Math.sin(free.yaw), fz = Math.cos(free.yaw);
      if (Math.hypot(free.x - L.places[0].x, free.z - L.places[0].z) < 2) {
        // the head of the line is at the desk already (a precinct desk, a counter): served where they stand; the line
        // moves up when they go
        head.window = free.id; L.busy.set(free.id, this.t + 60 + 120 * u01(hash(head.variant, Math.floor(this.t)))); continue;
      }
      // the head steps up to the window: in front of the server, facing them
      head.order = -1; head.window = free.id; head.tx = free.x + fx * 1.1; head.tz = free.z + fz * 1.1; head.ty = head.y; head.next = 'served';
      { // out of the line sideways first (toward the window's side), not brushing along everyone still in it
        const lx = Math.sin(head.slot.yaw), lz = Math.cos(head.slot.yaw), side = Math.sign((head.tx - head.x) * lz - (head.tz - head.z) * lx) || 1;
        head.via = [head.x + lz * side * 0.9, head.z - lx * side * 0.9];
      }
      L.busy.set(free.id, this.t + 1e9);
      // the rest shuffle forward one place
      for (const p of inLine.slice(1)) { const to = L.places[p.order - 1]; if (!to) continue; p.order--; p.tx = to.x; p.tz = to.z; p.ty = to.y; p.next = 'slot'; }
    }
    // someone new at the back of a line that's short for the hour, if nobody's looking there
    for (const L of H.lines.values()) {
      const inLine = [...H.people.values()].filter((p) => p.slot.line === L.id && p.order >= 0);
      if (inLine.length >= L.target) continue;
      const last = inLine.reduce((m, p) => Math.max(m, p.order, p.tx !== undefined && p.next === 'slot' ? p.order : -1), -1);
      const back = L.places[last + 1];
      if (!back || (cam && visibleAt(back.x, back.z, cam))) continue;
      let clear = true; for (const q of H.people.values()) if (Math.hypot(q.x - back.x, q.z - back.z) < 0.6) clear = false;
      if (!clear) continue;
      const k = Math.floor(this.t * 10), q = this.person(back, hash(strHash(back.id) ^ this.seed, k) & 0xffffff);
      q.id = ID_BASE + (hash(strHash(back.id), k) % 0x3fffffff); H.people.set(`${back.id}#${k}`, q);
    }
  }

  private move(H: Hero, p: Person, dt: number, cam: { x: number; z: number; dx?: number; dz?: number } | null) {
    if (p.leaveWhenHidden && (!cam || !visible(p, cam))) { for (const [k, q] of H.people) if (q === p) H.people.delete(k); return; }
    if (p.tx !== undefined && p.tz !== undefined) {
      const gx = p.via ? p.via[0] : p.tx, gz = p.via ? p.via[1] : p.tz;
      const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz), v = p.run ? 3.6 : p.next === 'slot' ? 0.7 : 1.1;
      if (p.via && d < 0.15) { p.via = undefined; return; }
      if (d > 0.05) {
        let mx = dx / d, mz = dz / d, lat = 0, blocked = false;
        // round the people standing in the way (they don't move for us); someone standing on the very spot: wait
        for (const q of H.people.values()) {
          if (q === p) continue;
          const rx = q.x - p.x, rz = q.z - p.z, r = Math.hypot(rx, rz);
          const R = q.slot.pose === 'lie' && q.tx === undefined ? 1.3 : 1.0; // (a bed is long)
          if (r > R || r < 1e-3) continue;
          const ahead = rx * mx + rz * mz, side = rx * -mz + rz * mx;
          if (ahead > -0.1) lat -= Math.sign(side || (p.id < q.id ? 1 : -1)) * (R - r) * 2.2;
          if (!p.run && ahead > 0 && ahead < 0.5 && Math.abs(side) < 0.3 && Math.hypot(gx - q.x, gz - q.z) < 0.45) blocked = true;
        }
        if (blocked) { p.speed = 0; p.state = 'idle'; return; }
        const nx = mx - mz * lat, nz = mz + mx * lat, nl = Math.hypot(nx, nz) || 1; mx = nx / nl; mz = nz / nl;
        const st = Math.min(d, v * dt); p.x += mx * st; p.z += mz * st; p.y = p.ty ?? p.y;
        p.yaw = Math.atan2(-mx, -mz); p.speed = v; p.state = p.run ? 'flee' : 'walk'; return;
      }
      p.x = p.tx; p.z = p.tz; p.tx = p.tz = undefined; p.speed = 0;
      const s = p.slot;
      if (p.next === 'out') { if (p.run) this.onFled?.(p.x, p.z, p.sx, p.sz, archetypeFor(s.role)); for (const [k, q] of H.people) if (q === p) H.people.delete(k); return; }
      if (p.next === 'served') { const w = H.byId.get(p.window!); if (w) p.yaw = w.yaw; p.state = 'idle'; const L = H.lines.get(s.line!); if (L) L.busy.set(p.window!, this.t + 60 + 120 * u01(hash(p.variant, Math.floor(this.t)))); }
      else if (p.next === 'slot') { const pl = H.lines.get(s.line!)?.places[p.order]; p.yaw = (pl?.yaw ?? s.yaw) + Math.PI; p.state = 'queue'; }
      else if (p.next === 'dwell') { p.state = 'idle'; p.dwell = 8 + 12 * u01(hash(p.variant, Math.floor(this.t))); }
      else { p.yaw = s.yaw + Math.PI; p.state = poseState(s); p.dwell = 15 + 30 * u01(hash(p.variant, Math.floor(this.t) + 1)); }
      p.next = p.next === 'dwell' ? 'home' : undefined;
      return;
    }
    // rounds: staff with walk targets go and stand by one, then come home
    const walk = p.slot.walk;
    if (!walk?.length || p.order >= 0 || p.window) return;
    p.dwell -= dt; if (p.dwell > 0) return;
    const atHome = Math.hypot(p.x - p.slot.x, p.z - p.slot.z) < 0.1;
    if (atHome) {
      const tgt = H.byId.get(walk[hash(p.variant, Math.floor(this.t)) % walk.length]); if (!tgt) { p.dwell = 20; return; }
      // stand beside it (about 0.8 m off, on our side), on a spot nobody else is standing on
      let a0 = Math.atan2(p.x - tgt.x, p.z - tgt.z);
      if (tgt.pose === 'lie') { const b = tgt.yaw + Math.PI / 2; a0 = Math.cos(a0 - b) >= 0 ? b : b + Math.PI; } // (beside a bed, not along it)
      let spot: [number, number] | null = null;
      for (const r of [0.8, 1.1]) for (const da of [0, 0.9, -0.9, 1.8, -1.8]) {
        if (spot) break;
        const cx = tgt.x + Math.sin(a0 + da) * r, cz = tgt.z + Math.cos(a0 + da) * r;
        let ok = true; for (const q of H.people.values()) if (q !== p && Math.hypot(q.x - cx, q.z - cz) < 0.65 && (q.tx === undefined)) { ok = false; break; }
        for (const q of H.people.values()) if (q !== p && q.tx !== undefined && Math.hypot(q.tx - cx, q.tz! - cz) < 0.65) ok = false;
        for (const q of H.people.values()) if (q !== p && Math.hypot(q.slot.x - cx, q.slot.z - cz) < 1.1) ok = false; // (clear of their own post: they come back to it)
        if (ok) spot = [cx, cz];
      }
      if (!spot) { p.dwell = 10; return; }
      p.tx = spot[0]; p.tz = spot[1]; p.ty = p.slot.y; p.next = 'dwell';
    } else { p.tx = p.slot.x; p.tz = p.slot.z; p.ty = p.slot.y; p.next = 'home'; }
  }

  /** Which of the present people are drawn: prio 1 always, then by camera relevance, within the tier's budget. */
  private pick(H: Hero, cam: { x: number; y?: number; z: number; dx?: number; dz?: number } | null) {
    const N = OCC_BUDGET[this.tier];
    const all = [...H.people.values()];
    const score = new Map<Person, number>();
    for (const p of all) {
      const pr = p.slot.prio ?? 2;
      let d = cam ? Math.hypot(p.x - cam.x, p.z - cam.z) + (cam.y !== undefined ? Math.abs(p.y - cam.y) * 2 : 0) : 0;
      if (cam && cam.dx !== undefined && cam.dz !== undefined && d > 0.5 && ((p.x - cam.x) * cam.dx + (p.z - cam.z) * cam.dz) / d < 0.2) d *= 1.8; // behind or beside the camera
      if (pr === 3) d += 8;
      if (p.shown) d *= 0.85; // (hysteresis: no swapping as the camera turns)
      // (whoever runs the place, where the slot gives no priority: a pool hall's rack man before its twentieth player)
      const keeper = p.slot.prio === undefined && GENERIC.has(p.slot.role) && isStaff(p.slot.role);
      score.set(p, pr === 1 ? -1e6 + d : keeper ? -1e5 + d : d);
    }
    // a queue reads from its head: nobody at place k is shown without the places before it
    const byLine = new Map<string, Person[]>();
    for (const p of all) if (p.slot.line && p.order >= 0) (byLine.get(p.slot.line) ?? byLine.set(p.slot.line, []).get(p.slot.line)!).push(p);
    for (const ps of byLine.values()) { ps.sort((a, b) => a.order - b.order); let m = -Infinity; for (const p of ps) { m = Math.max(m, score.get(p)!); score.set(p, m + p.order * 1e-3); } }
    all.sort((a, b) => score.get(a)! - score.get(b)!);
    all.forEach((p, i) => { p.shown = i < N; });
  }
}

function poseState(s: OccSlot): string {
  switch (s.pose) {
    case 'sit': return 'act:sitstoop'; // the crowd's seated clip
    case 'lie': return 'down'; // lying flat (on a bed: y = mattress top) until characters add a bed pose
    case 'queue': return 'queue';
    default: return 'idle';
  }
}
function visibleAt(x: number, z: number, cam: { x: number; z: number; dx?: number; dz?: number }): boolean {
  const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz);
  if (d > 40) return false;
  if (cam.dx === undefined || cam.dz === undefined || d < 1) return true;
  return (dx * cam.dx + dz * cam.dz) / d > 0.5;
}
function visible(p: { x: number; z: number; shown: boolean }, cam: { x: number; z: number; dx?: number; dz?: number }): boolean { return p.shown && visibleAt(p.x, p.z, cam); }
