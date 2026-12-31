/**
 * Room-tone recipes for every interior kind (interiors' src/interiors/catalog.ts KINDS + narrative's content/interiors.json
 * kinds) and the hero interiors by id. A recipe is a few continuous layers built from the live synth sources (AC units,
 * mains hum, machine textures, walla) plus periodic signature one-shots (baked, self-made: register bells, split-flap boards,
 * typewriters, billiard clicks...). Heroes override their kind so the Arden bar, the Varelas cold-storage vault or the
 * concourse each sound like themselves.
 */
/**
 * 'heat': only in New York's heating season (October through May: steam heat, radiators hissing and knocking);
 * 'summer': only outside it (window box fans). Unmarked layers and events play all year.
 */
export type Season = 'heat' | 'summer';
export type Layer = { season?: Season } & (
  | { t: 'ac'; seed: number; gain?: number } | { t: 'hum'; gain?: number } | { t: 'wind'; seed: number; gain?: number }
  /** Band-limited noise with square AM: fans, machines, sewing, dryers, clatter. */
  | { t: 'tex'; noise: 'white' | 'pink' | 'brown'; f: number; q: number; am: number; depth: number; gain: number; /** a machine someone has to be working */ work?: true }
  /** Talk; `lp` (Hz) puts it behind a wall (a neighbor's television, the next room). */
  | { t: 'walla'; talkers: number; density: number; excite?: number; gain: number; lp?: number }
  /** A film's soundtrack heard in the house (the cinema's own score generator), low-passed at `lp`. */
  | { t: 'film'; gain: number; lp: number });
/** [family, mean interval s, gain, rate lo, rate hi, season?] */
export type Ev = [string, number, number, number, number, Season?];
/** `machine`: a scheduled machine the room runs (roomTone.ts): 'teleprinter' = message bursts at ~10 characters a second. */
export interface Recipe { layers: Layer[]; events?: Ev[]; reverb?: string; note: string; machine?: 'teleprinter' }

const FRIDGE: Layer = { t: 'tex', noise: 'brown', f: 120, q: 1, am: 0.15, depth: 0.25, gain: 0.08 };
const FAN: Layer = { t: 'tex', noise: 'pink', f: 500, q: 0.9, am: 7, depth: 0.25, gain: 0.08 };
const TYPING: Ev = ['ui.move', 0.35, 0.22, 0.85, 1.1];
const PHONE: Ev = ['phone.ring', 70, 0.35, 0.95, 1.05];
/** Behind a lunch counter: plates, eggs on the griddle, the spatula, coffee, spoons, an order up. */
const COUNTER: Ev[] = [['food.plate', 4.5, 0.32, 0.92, 1.12], ['food.egg', 21, 0.4, 0.95, 1.05], ['food.scrape', 11, 0.28, 0.93, 1.08], ['food.passbell', 34, 0.22, 0.99, 1.01], ['food.spoon', 9, 0.2, 0.92, 1.1], ['food.pour', 17, 0.28, 0.95, 1.05]];
const REGISTER: Ev = ['register.ring', 40, 0.4, 0.95, 1.05];
const DOOR: Ev = ['door.slam', 45, 0.25, 0.9, 1.1];
/** Steam heat: a valve's hiss, and the risers knocking (water hammer). */
const STEAM: Layer = { season: 'heat', t: 'tex', noise: 'white', f: 6500, q: 0.8, am: 0.07, depth: 0.5, gain: 0.025 };
const KNOCK = (every: number, gain: number): Ev => ['radiator.knock', every, gain, 0.9, 1.1, 'heat'];
/** A window box fan, summer. */
const BOXFAN: Layer = { season: 'summer', t: 'tex', noise: 'pink', f: 380, q: 0.9, am: 11, depth: 0.3, gain: 0.1 };

export const RECIPES: Record<string, Recipe> = {
  // --- generic kinds
  pawn: { note: 'fluorescent hum, a fan, the register now and then', layers: [{ t: 'hum', gain: 0.8 }, FAN], events: [REGISTER, DOOR] },
  tenement: { note: 'a radiator ticking, a neighbor\'s muffled talk through the wall, plumbing', layers: [{ t: 'walla', talkers: 2, density: 0.25, gain: 0.25 }, { t: 'tex', noise: 'brown', f: 200, q: 1, am: 0.3, depth: 0.6, gain: 0.05 }], events: [['drip', 9, 0.3, 0.9, 1.1], ['step.wood', 6, 0.18, 0.9, 1.1]] },
  loft: { note: 'sewing machines in rows, the cutting floor', layers: [{ t: 'hum', gain: 0.5 }, FAN, { t: 'tex', noise: 'white', f: 2400, q: 2.5, am: 21, depth: 0.85, gain: 0.4, work: true }, { t: 'tex', noise: 'pink', f: 700, q: 1, am: 21, depth: 0.7, gain: 0.32, work: true }], events: [['vendor.steam', 25, 0.3, 1.2, 1.3]] },
  barber: { note: 'clippers, a fan, the chair pump', layers: [FAN, { t: 'walla', talkers: 2, density: 0.3, gain: 0.25 }], events: [['clipper.buzz', 12, 0.3, 0.95, 1.05], DOOR] },
  sro: { note: 'fan and hum, a lobby radiator', layers: [{ t: 'ac', seed: 13 }, { t: 'hum' }] },
  coffee_shop: { note: 'the urn, crockery, a counter of talk', layers: [{ t: 'walla', talkers: 4, density: 0.5, gain: 0.4 }, FRIDGE, { t: 'tex', noise: 'white', f: 5200, q: 0.8, am: 9, depth: 0.6, gain: 0.04 }], events: [REGISTER, ['impact.light', 14, 0.12, 2.2, 2.6]] },
  florist: { note: 'the cooler compressor, misting, paper', layers: [FRIDGE, { t: 'tex', noise: 'white', f: 6000, q: 0.7, am: 0.2, depth: 0.8, gain: 0.03 }], events: [['paper.crumple', 9, 0.3, 0.9, 1.1], REGISTER] },
  office_lobby: { note: 'marble: footsteps carry, the elevator bank', layers: [{ t: 'hum', gain: 0.6 }, { t: 'walla', talkers: 3, density: 0.25, gain: 0.2 }], events: [['step.granite', 1.4, 0.2, 0.9, 1.1], ['elevator.ding', 35, 0.35, 1, 1]] },
  liquor: { note: 'cooler compressors, bottles', layers: [FRIDGE, { t: 'hum', gain: 0.6 }], events: [['glass', 30, 0.12, 1.6, 2], REGISTER] },
  pool_hall: { note: 'clicks and rolls, low talk, smoke', layers: [{ t: 'walla', talkers: 4, density: 0.35, gain: 0.3 }, { t: 'hum', gain: 0.5 }], events: [['billiard.click', 4, 0.45, 0.95, 1.05]] },
  newsstand: { note: 'paper and coins', layers: [FAN], events: [['paper.crumple', 6, 0.3, 0.9, 1.2], ['vendor.change', 18, 0.35, 0.95, 1.05]] },
  bar: { note: 'low talk, glasses (the jukebox only while radio is on)', layers: [{ t: 'walla', talkers: 4, density: 0.5, gain: 1.3 }, { ...FRIDGE, gain: 0.12 }, { ...FAN, gain: 0.05 }], events: [['glass', 20, 0.1, 1.8, 2.2], REGISTER] },
  hotel_lobby: { note: 'a big quiet room: the desk bell, the elevator, footsteps', layers: [{ t: 'ac', seed: 21, gain: 0.7 }, { t: 'walla', talkers: 2, density: 0.2, gain: 0.15 }], events: [['vendor.bell', 60, 0.15, 1.6, 1.8], ['elevator.ding', 50, 0.3, 1, 1], ['step.tile', 3, 0.15, 0.9, 1.1]] },
  clothing: { note: 'hangers on rails, a fan, the register', layers: [FAN], events: [['fence.rattle', 15, 0.08, 2.2, 2.6], REGISTER] },
  deli: { note: 'the slicer, the cooler, orders called', layers: [FRIDGE, { t: 'walla', talkers: 3, density: 0.4, gain: 0.35 }], events: [['keycut', 25, 0.2, 0.6, 0.7], REGISTER] },
  bodega: { note: 'cooler hum, a radio-less counter, the bell on the door', layers: [FRIDGE, { t: 'hum', gain: 0.7 }], events: [['vendor.bell', 40, 0.15, 2, 2.2], REGISTER] },
  apartment_lobby: { note: 'tile and mailboxes; the street through the door', layers: [{ t: 'hum', gain: 0.5 }], events: [['step.tile', 8, 0.15, 0.9, 1.1], DOOR] },
  shoe_repair: { note: 'the finishing wheel, hammering', layers: [{ t: 'tex', noise: 'white', f: 1800, q: 1.5, am: 24, depth: 0.5, gain: 0.08 }], events: [['impact.light', 2.5, 0.12, 2.6, 3]] },
  beauty: { note: 'hood dryers, talk', layers: [{ t: 'tex', noise: 'pink', f: 900, q: 0.8, am: 0.3, depth: 0.1, gain: 0.12 }, { t: 'walla', talkers: 3, density: 0.45, gain: 0.35 }] },
  gym: { note: 'the bag, the speed bag, ropes, a big room', layers: [{ t: 'walla', talkers: 2, density: 0.2, gain: 0.2 }], events: [['impact.light', 1.2, 0.2, 0.7, 0.85], ['foley.cloth', 4, 0.2, 0.9, 1.1]] },
  diner: { note: 'ceiling fans, the griddle, crockery', layers: [{ t: 'ac', seed: 11 }, { t: 'tex', noise: 'white', f: 5200, q: 0.8, am: 9, depth: 0.6, gain: 0.05 }, { t: 'walla', talkers: 4, density: 0.45, gain: 0.7 }], events: [REGISTER, ...COUNTER] },
  union_hall: { note: 'folding chairs, a meeting murmur', layers: [{ t: 'walla', talkers: 6, density: 0.5, gain: 0.45 }, { t: 'hum', gain: 0.5 }], events: [['impact.light', 20, 0.1, 1.4, 1.6]] },
  laundromat: { note: 'dryers turning, a washer on spin', layers: [{ t: 'tex', noise: 'brown', f: 160, q: 0.8, am: 0.9, depth: 0.5, gain: 0.16 }, { t: 'tex', noise: 'pink', f: 600, q: 0.7, am: 0.9, depth: 0.4, gain: 0.08 }], events: [['impact.light', 6, 0.1, 1.6, 1.9]] },
  tailor: { note: 'one sewing machine, the steam press', layers: [{ t: 'tex', noise: 'white', f: 2400, q: 2.5, am: 18, depth: 0.85, gain: 0.08, work: true }], events: [['vendor.steam', 18, 0.35, 1.2, 1.3]] },
  church: { note: 'a big stone hush, candles, a pew creak, the street far off', layers: [{ t: 'wind', seed: 31, gain: 0.25 }], events: [['step.stoop', 20, 0.12, 0.9, 1.1]] },
  hardware: { note: 'the key machine, bins, the register', layers: [FAN], events: [['keycut', 30, 0.3, 1, 1], ['fence.rattle', 25, 0.06, 2.4, 2.8], REGISTER] },
  garage: { note: 'air tools, a compressor, a radio-less bay', layers: [{ t: 'tex', noise: 'brown', f: 110, q: 1, am: 0.08, depth: 0.7, gain: 0.12 }], events: [['air.ratchet', 9, 0.4, 0.95, 1.05], ['impact.metal', 14, 0.25, 1.2, 1.5]] },
  fur_showroom: { note: 'hushed, cold-storage hum behind the wall', layers: [{ t: 'tex', noise: 'brown', f: 100, q: 1.2, am: 0.1, depth: 0.2, gain: 0.1 }, { t: 'walla', talkers: 2, density: 0.15, gain: 0.12 }] },
  garment_showroom: { note: 'rolling racks, buyers talking', layers: [{ t: 'walla', talkers: 3, density: 0.4, gain: 0.35 }], events: [['cart.rattle', 15, 0.25, 1.1, 1.3]] },
  cinema_lobby: { note: 'the popcorn machine, the film through the doors', layers: [{ t: 'tex', noise: 'white', f: 1800, q: 1.5, am: 24, depth: 0.9, gain: 0.04 }, { t: 'walla', talkers: 3, density: 0.25, gain: 0.2 }] },
  // narrative kinds
  precinct: { note: 'fluorescents, typewriters, phones', layers: [{ t: 'hum' }, { t: 'ac', seed: 12 }], events: [TYPING, PHONE] },
  shop: { note: 'a fan, the register', layers: [FAN], events: [REGISTER] },
  office: { note: 'typewriters, a phone, the radiator', layers: [{ t: 'hum', gain: 0.6 }, { t: 'ac', seed: 15, gain: 0.6 }], events: [TYPING, PHONE] },
  home: { note: 'the fridge, a clock, the building', layers: [FRIDGE, { t: 'tex', noise: 'white', f: 3000, q: 4, am: 1, depth: 1, gain: 0.015 }] },
  concourse: { note: 'the concourse: a thousand footsteps, the departures board, the PA', reverb: 'concourse', layers: [{ t: 'walla', talkers: 10, density: 0.8, excite: 0.3, gain: 0.7 }, { t: 'tex', noise: 'white', f: 3000, q: 1, am: 7, depth: 0.7, gain: 0.06 }, { t: 'wind', seed: 41, gain: 0.3 }], events: [['flap.clack', 25, 0.4, 0.95, 1.05], ['pa.chime', 75, 0.35, 1, 1]] },
};

/** Hero interiors by content id (content/interiors.json): the kind they sound like plus their own signature. */
export const HEROES: Record<string, Recipe> = {
  'interior.arden_lobby': { ...RECIPES.bar, note: "Rita's lobby bar: the bar, the porter's door", events: [...(RECIPES.bar.events ?? []), DOOR] },
  // The cops' bar on 31st St: a long room of low talk, the beer cooler under the counter, glasses, the till.
  'interior.shamrock_rail': { ...RECIPES.bar, note: "the cops' bar: a long narrow room, the beer cooler under the counter, glasses set down, the till", layers: [{ t: 'walla', talkers: 5, density: 0.55, excite: 0.35, gain: 1.0 }, { ...FRIDGE, gain: 0.12 }, { ...FAN, gain: 0.05 }], events: [['glass', 9, 0.1, 1.8, 2.3], ['impact.light', 13, 0.08, 1.9, 2.3], REGISTER, DOOR] },
  // The Eighth Avenue cafeteria: a big tiled room, steam tables, trays and crockery, the cashier's booth.
  'interior.royal_cafeteria': { ...RECIPES.diner, note: 'a cafeteria: tile and formica, the steam tables hissing, trays and crockery, the change booth', layers: [{ t: 'walla', talkers: 7, density: 0.55, gain: 1.1 }, { t: 'tex', noise: 'white', f: 4600, q: 0.7, am: 0.3, depth: 0.3, gain: 0.05 }, { ...FAN, gain: 0.1 }, { t: 'hum', gain: 0.5 }], events: [['food.plate', 2.8, 0.3, 0.9, 1.15], ['food.spoon', 7, 0.2, 0.92, 1.1], ['food.pour', 16, 0.25, 0.95, 1.05], ['vendor.change', 14, 0.3, 0.95, 1.05], ['fence.rattle', 17, 0.05, 2.6, 3.0], REGISTER, DOOR] },
  'interior.carmen_apartment': { ...RECIPES.home, note: "Carmen's kitchen: the fridge, a pot at a simmer, the clock, the building", layers: [...RECIPES.home.layers, { t: 'tex', noise: 'pink', f: 700, q: 1.4, am: 9, depth: 0.7, gain: 0.03 }] },
  'interior.varelas_vault': { note: 'cold storage: the big compressor, racks of coats deaden everything', reverb: 'bar', layers: [{ t: 'tex', noise: 'brown', f: 90, q: 1.5, am: 0.05, depth: 0.1, gain: 0.25 }, { t: 'hum', gain: 0.6 }] },
  'interior.varelas_office': { ...RECIPES.office, note: "Nick's office over the cutting floor", layers: [...RECIPES.office.layers, { t: 'tex', noise: 'white', f: 2400, q: 2.5, am: 21, depth: 0.85, gain: 0.04, work: true }] },
  'interior.herald_lunch_counter': { ...RECIPES.diner, note: "Lacy's lunch counter: the store's bustle around it", layers: [...RECIPES.diner.layers, { t: 'walla', talkers: 6, density: 0.6, gain: 0.3 }] },
  // The 1968 station under the Garden: low, terrazzo underfoot, eggcrate and tile overhead; tubes hum, a third of them sick.
  'interior.penn_station_concourse': { note: 'Penn Station 1974: fluorescent hum, stale moving air, trains under the floor; crowd, steps and board in grandCentral.ts', reverb: 'penn', layers: [{ t: 'hum', gain: 0.4 }, { t: 'tex', noise: 'pink', f: 300, q: 0.7, am: 0.12, depth: 0.15, gain: 0.06 }, { t: 'tex', noise: 'brown', f: 48, q: 1.1, am: 0.035, depth: 0.95, gain: 0.09 }], events: [['signal.click', 16, 0.14, 0.7, 0.9], ['paper.crumple', 20, 0.12, 0.9, 1.1], ['cart.rattle', 45, 0.14, 0.9, 1.1]] },
  'interior.grand_central_lower': { note: 'Grand Central lower level: tiled ramps, track gates; the subway through the floor, lockers', reverb: 'gc_lower', layers: [{ t: 'tex', noise: 'pink', f: 240, q: 0.8, am: 0.1, depth: 0.1, gain: 0.045 }, { t: 'hum', gain: 0.45 }, { t: 'tex', noise: 'brown', f: 52, q: 1.1, am: 0.04, depth: 0.95, gain: 0.08 }], events: [['impact.metal', 38, 0.1, 1.5, 1.8], ['paper.crumple', 22, 0.1, 0.9, 1.1]] },
  'interior.gc_whispering_gallery': { note: 'the whispering arches: low tiled vaults, nearly empty; the dining level behind', reverb: 'gc_whisper', layers: [{ t: 'tex', noise: 'pink', f: 260, q: 0.8, am: 0.08, depth: 0.1, gain: 0.025 }] },
  // Grand Central (interiors Phase 2): the crowd, footsteps, board and PA come from world/grandCentral.ts; the recipe is
  // the room's air (the vault's slow draught, the ventilation) and its acoustics.
  // The Madison Square slice heroes (interiors' gen/heroes/madison.ts):
  // Next door on W 23rd: a public telegraph counter under an old plaster ceiling, teleprinters running behind the brass grilles.
  'interior.western_reunion': { note: 'telegraph office: teleprinters behind the counter, fluorescents, the counter bell, forms', reverb: 'telegraph', machine: 'teleprinter',
    layers: [{ t: 'hum', gain: 0.8 }, { t: 'tex', noise: 'brown', f: 62, q: 1.2, am: 0.2, depth: 0.15, gain: 0.07 }, { t: 'walla', talkers: 2, density: 0.25, gain: 0.18 }],
    events: [['vendor.bell', 45, 0.22, 1.6, 1.7], ['paper.crumple', 16, 0.14, 1.0, 1.25], DOOR] },
  // 186 Fifth on the corner (interiors, 30 December): Frankly Orange, frankfurters and juice, two street doors.
  'interior.mad_telegraph': { note: 'Frankly Orange: frankfurters on the griddle, the juice bubblers, a cooler, people eating on their feet, two street doors', reverb: 'diner',
    layers: [{ ...FRIDGE, gain: 0.09 }, { t: 'tex', noise: 'white', f: 5200, q: 0.8, am: 9, depth: 0.6, gain: 0.05 }, { t: 'tex', noise: 'pink', f: 620, q: 1.6, am: 3.2, depth: 0.75, gain: 0.07 }, { t: 'walla', talkers: 4, density: 0.5, excite: 0.35, gain: 0.55 }],
    events: [['food.scrape', 8, 0.26, 0.93, 1.08], ['food.pour', 9, 0.3, 1.1, 1.25], ['paper.crumple', 11, 0.2, 1, 1.2], ['vendor.change', 17, 0.28, 0.95, 1.05], REGISTER, ['door.slam', 26, 0.2, 0.95, 1.15]] },
  // 200 Fifth, the International Toy Center: a terrazzo and marble lobby, two elevator banks, a guard's desk.
  'interior.mad_toy_center': { note: 'Toy Center lobby: terrazzo heels that ring, the elevator banks, a guard\'s murmur', reverb: 'toy_lobby',
    layers: [{ t: 'hum', gain: 0.45 }, { t: 'walla', talkers: 3, density: 0.2, gain: 0.16 }],
    events: [['step.granite', 1.6, 0.22, 0.95, 1.2], ['elevator.ding', 28, 0.35, 1, 1], ['elevator.doors', 34, 0.25, 0.95, 1.05], DOOR] },
  // The cigar store in the Flatiron's prow: a wedge of a room lined with glass cases and stock: small and dead.
  'interior.mad_prow_cigar': { note: 'prow cigar store: a small dead room, the fan, the register, the bell on the door, magazines', reverb: 'cigar_store',
    layers: [FAN, { t: 'walla', talkers: 1, density: 0.3, gain: 0.22 }],
    events: [REGISTER, ['vendor.bell', 50, 0.2, 2.0, 2.2], ['paper.crumple', 22, 0.16, 1.1, 1.35]] },
  'interior.grand_central_concourse': { note: 'Grand Central Main Concourse: air and ventilation; crowd, steps, board, PA in grandCentral.ts', reverb: 'gc_concourse', layers: [{ t: 'wind', seed: 41, gain: 0.22 }, { t: 'tex', noise: 'pink', f: 220, q: 0.8, am: 0.1, depth: 0.1, gain: 0.05 }] },
  'interior.grand_central_waiting_room': { note: 'Grand Central main waiting room: a quieter hall off the concourse', reverb: 'gc_waiting', layers: [{ t: 'tex', noise: 'pink', f: 260, q: 0.8, am: 0.1, depth: 0.1, gain: 0.035 }, { t: 'hum', gain: 0.25 }], events: [['paper.crumple', 14, 0.12, 0.9, 1.1], ['foley.cloth', 11, 0.1, 0.9, 1.1]] },
  'interior.garden_lobby': { ...RECIPES.concourse, reverb: 'office_lobby', note: 'the Garden lobby: crowd and doors', events: [DOOR] },
  'interior.teletrack': { note: 'OTB parlor: a tense crowd, the results board, pencils', layers: [{ t: 'walla', talkers: 6, density: 0.6, excite: 0.5, gain: 0.5 }, { t: 'hum', gain: 0.7 }], events: [['flap.clack', 40, 0.35, 1.05, 1.15], ['paper.crumple', 7, 0.25, 0.9, 1.1]] },
  'interior.ticker_bureau': { ...RECIPES.office, note: 'the night photo desk: the wire machine, the scanner, typewriters', events: [TYPING, ['teleprinter', 14, 0.35, 0.95, 1.05], PHONE] },
  'interior.telegraph_office': { ...RECIPES.office, note: 'counter, the teleprinters', events: [['teleprinter', 9, 0.35, 0.95, 1.05]] },
  'interior.feld_loft': RECIPES.loft,
  'interior.corner_pocket': RECIPES.pool_hall,
  'interior.moss_barbers': RECIPES.barber,
  'interior.krause_hardware': RECIPES.hardware,
  'interior.dukes_garage': RECIPES.garage,
  'interior.carriers_garage': { ...RECIPES.garage, note: 'truck bays: idling diesels, the dispatch booth', layers: [...RECIPES.garage.layers, { t: 'tex', noise: 'brown', f: 60, q: 1, am: 13.5, depth: 0.7, gain: 0.12 }] },
  // Hero rooms (oversight 2026-12-03, ids from interiors' INTERIORS_PROGRESS.md / content/interiors.json):
  'interior.bank_branch': { ...RECIPES.office_lobby, note: 'the banking floor: marble carries voices and heels up into a tall bright hall; tellers stamping, an adding machine, the clock', layers: [{ t: 'hum', gain: 0.15 }, { t: 'walla', talkers: 6, density: 0.45, excite: 0.45, gain: 0.4 }, { t: 'tex', noise: 'white', f: 3400, q: 4, am: 1, depth: 1, gain: 0.08 }, { t: 'tex', noise: 'white', f: 2200, q: 0.8, am: 0.07, depth: 0.2, gain: 0.02 }], events: [['step.granite', 1.6, 0.2, 0.9, 1.1], ['impact.light', 6, 0.14, 1.7, 2], ['teleprinter', 40, 0.12, 1.3, 1.4], DOOR] },
  'interior.velvet_moon_lobby': { ...RECIPES.cinema_lobby, note: 'the Velvet Moon lobby: popcorn machine, the box office, the feature through the doors', layers: [{ t: 'tex', noise: 'white', f: 3200, q: 1.2, am: 24, depth: 0.9, gain: 0.09 }, { t: 'walla', talkers: 3, density: 0.3, gain: 0.22 }, { t: 'film', gain: 0.3, lp: 280 }], events: [REGISTER, DOOR] },
  'interior.velvet_moon_auditorium': { note: 'the house: the projector whirring at the back, the soundtrack, an audience murmuring and shifting in the seats', reverb: 'cinema', layers: [{ t: 'film', gain: 0.5, lp: 3200 }, { t: 'tex', noise: 'white', f: 1800, q: 1.5, am: 24, depth: 0.9, gain: 0.035 }, { t: 'tex', noise: 'brown', f: 140, q: 1, am: 24, depth: 0.4, gain: 0.05 }, { t: 'walla', talkers: 5, density: 0.15, excite: 0.05, gain: 0.12 }], events: [['foley.cloth', 6, 0.15, 0.9, 1.1], ['paper.crumple', 25, 0.12, 0.9, 1.2]] },
  'interior.pennington_er': { note: 'Pennington General ER: fluorescent ballast buzz, patient monitors, the PA chime and page, gurney wheels, staff and patients', reverb: 'precinct', layers: [{ t: 'hum', gain: 0.4 }, { t: 'tex', noise: 'white', f: 240, q: 6, am: 120, depth: 0.9, gain: 0.16 }, { t: 'tex', noise: 'white', f: 480, q: 6, am: 120, depth: 0.9, gain: 0.12 }, { t: 'tex', noise: 'white', f: 1900, q: 3, am: 120, depth: 0.9, gain: 0.12 }, { t: 'tex', noise: 'white', f: 1100, q: 0.6, am: 0.1, depth: 0.1, gain: 0.02 }, { t: 'ac', seed: 17, gain: 0.15 }, { t: 'walla', talkers: 5, density: 0.45, excite: 0.35, gain: 0.35 }], events: [['monitor.beep', 0.85, 0.12, 0.98, 1.02], ['pa.chime', 75, 0.35, 1, 1], ['cart.rattle', 30, 0.25, 1.2, 1.4], PHONE, DOOR] },
  'interior.corwin_lobby': { ...RECIPES.sro, note: 'the Corwin lobby: the street rumbling through the doors, two residents talking low by the mailboxes, steam heat hissing and knocking in winter, a box fan by the desk in summer, the cage elevator, the desk bell', layers: [{ t: 'ac', seed: 13, gain: 0.4 }, { t: 'hum', gain: 0.2 }, { t: 'tex', noise: 'brown', f: 85, q: 0.7, am: 0.12, depth: 0.4, gain: 0.16 }, { t: 'walla', talkers: 3, density: 0.35, excite: 0.1, gain: 0.45 }, STEAM, { ...BOXFAN, gain: 0.16 }], events: [KNOCK(30, 0.35), ['elevator.ding', 60, 0.25, 0.9, 0.95], ['vendor.bell', 70, 0.15, 1.6, 1.8], DOOR] },
  'interior.corwin_floor11': { note: 'the 11th-floor corridor and rooms: a neighbor\'s television through the wall, plumbing; radiators in winter, box fans in summer', layers: [{ t: 'walla', talkers: 2, density: 0.6, excite: 0.6, gain: 0.8, lp: 900 }, { t: 'tex', noise: 'brown', f: 200, q: 1, am: 0.3, depth: 0.6, gain: 0.05 }, { ...STEAM, gain: 0.012 }, { ...BOXFAN, gain: 0.05 }], events: [KNOCK(35, 0.4), ['drip', 11, 0.15, 0.9, 1.1], ['door.slam', 80, 0.12, 0.9, 1.1]] },
  'interior.corwin_9f': { ...RECIPES.home, note: "Teddy's 9F: the fridge, a clock, a TV next door; the radiator in winter, the window fan in summer", layers: [...RECIPES.home.layers, { t: 'walla', talkers: 2, density: 0.45, excite: 0.4, gain: 0.2, lp: 450 }, { ...STEAM, gain: 0.018 }, { ...BOXFAN, gain: 0.14 }], events: [KNOCK(50, 0.35)] },
  'interior.corwin_basement': { note: 'the boiler room: the burner roaring in winter (idling on hot water in summer), pipes ticking and knocking', reverb: 'garage', layers: [{ season: 'heat', t: 'tex', noise: 'brown', f: 90, q: 0.9, am: 0.2, depth: 0.2, gain: 0.18 }, { t: 'tex', noise: 'brown', f: 110, q: 1.2, am: 0.05, depth: 0.5, gain: 0.16 }, { t: 'tex', noise: 'pink', f: 400, q: 1, am: 6, depth: 0.3, gain: 0.08 }], events: [KNOCK(14, 0.45), ['impact.metal', 25, 0.12, 1.8, 2.2], ['drip', 6, 0.2, 0.9, 1.1]] },
  'interior.station_house_desk': { ...RECIPES.precinct, note: 'Midtown Central desk: fluorescents, typewriters, phones, the teletype, the desk sergeant\'s counter talk, the cells\' doors', layers: [{ t: 'hum' }, { t: 'ac', seed: 12, gain: 0.8 }, { t: 'walla', talkers: 4, density: 0.4, excite: 0.35, gain: 0.3 }], events: [TYPING, PHONE, ['teleprinter', 35, 0.25, 0.95, 1.05], ['impact.metal', 50, 0.2, 0.7, 0.8], DOOR] },
  'interior.fifth_ave_tower': RECIPES.office_lobby,
  'interior.pennsylvania_ballroom': { ...RECIPES.bar, reverb: 'union_hall', note: 'ballroom: a big room of talk and glasses', layers: [{ t: 'walla', talkers: 8, density: 0.6, gain: 0.55 }] },
  'interior.pigeon_roof': { note: "the Commodore's roof: wind, the city below, the coop", reverb: 'rooftop', layers: [{ t: 'wind', seed: 9 }, { t: 'wind', seed: 10 }], events: [['bird.pigeon', 4, 0.4, 0.9, 1.1]] },
  'interior.lisle_office': RECIPES.office,
  // Rooms that opened after the first list (30 December): they shared their kind's sound, so a closed shop rang a till and a shaft had an air conditioner.
  'interior.mcalpin_lobby': { note: "the McAlpin's lobby, three stories of tired marble: old residents by the television, the fluorescent light over the desk, elevators, steam heat", reverb: 'grand_lobby',
    layers: [{ t: 'hum', gain: 0.3 }, { t: 'tex', noise: 'pink', f: 260, q: 0.8, am: 0.1, depth: 0.12, gain: 0.05 }, { t: 'tex', noise: 'white', f: 480, q: 6, am: 120, depth: 0.9, gain: 0.1 }, { t: 'walla', talkers: 3, density: 0.15, excite: 0.05, gain: 0.18 }, { t: 'walla', talkers: 2, density: 0.95, excite: 0.5, gain: 0.24, lp: 1500 }, STEAM],
    events: [['step.granite', 3.2, 0.2, 0.9, 1.1], ['elevator.ding', 42, 0.3, 0.92, 0.96], ['elevator.doors', 47, 0.25, 0.9, 1], ['vendor.bell', 75, 0.18, 1.6, 1.8], KNOCK(45, 0.25), DOOR] },
  'interior.zelnicks': { note: "Zelnick's delicatessen: the garment trade at small tables, the steam box, the slicer, plates, orders up", reverb: 'diner',
    layers: [{ ...FRIDGE, gain: 0.05 }, { t: 'tex', noise: 'white', f: 4300, q: 0.7, am: 0.35, depth: 0.45, gain: 0.05 }, { t: 'walla', talkers: 7, density: 0.7, excite: 0.45, gain: 0.95 }],
    events: [['keycut', 19, 0.16, 0.5, 0.58], ['food.plate', 3.4, 0.34, 0.92, 1.1], ['food.scrape', 13, 0.22, 1.05, 1.2], ['food.passbell', 26, 0.24, 0.94, 0.98], ['food.spoon', 7, 0.2, 0.92, 1.1], REGISTER, DOOR] },
  'interior.iron_gate': { note: 'the chop house: a dark carpeted room, low talk in booths, knives and forks, the grill behind the pass', reverb: 'bar',
    layers: [{ t: 'walla', talkers: 5, density: 0.4, excite: 0.12, gain: 0.7 }, { t: 'tex', noise: 'white', f: 5200, q: 0.8, am: 9, depth: 0.6, gain: 0.02 }, { ...FAN, gain: 0.03 }], events: [['food.plate', 7, 0.24, 0.85, 0.95], ['food.spoon', 6, 0.22, 0.8, 0.95], ['glass', 24, 0.09, 1.7, 2]] },
  'interior.hanyang_house': { note: 'Hanyang House: a small dining room, a pot at a simmer, bowls and spoons, talk across the tables', reverb: 'diner',
    layers: [{ t: 'walla', talkers: 4, density: 0.55, excite: 0.3, gain: 0.55 }, { t: 'tex', noise: 'pink', f: 700, q: 1.4, am: 5, depth: 0.8, gain: 0.22 }, { ...FRIDGE, gain: 0.05 }], events: [['food.spoon', 4.5, 0.26, 1.0, 1.2], ['food.plate', 8, 0.26, 1.1, 1.3], ['food.pour', 21, 0.28, 0.95, 1.05], DOOR] },
  'interior.kafeneio': { note: 'Kafeneio Kastoria: men around tavli boards, checkers slapped down, dice, small cups on marble', reverb: 'pool_hall',
    layers: [{ t: 'walla', talkers: 4, density: 0.35, excite: 0.5, gain: 0.45 }, { ...FAN, gain: 0.16 }], events: [['billiard.click', 0.55, 0.55, 1.25, 1.5], ['impact.light', 5, 0.2, 1.8, 2.2], ['food.spoon', 9, 0.18, 1.1, 1.25], ['food.plate', 16, 0.2, 1.25, 1.4], ['food.pour', 38, 0.22, 1, 1.1], DOOR] },
  'interior.lucky_quarter': { note: 'Lucky Quarter Amusements: pinball rows, most of them out of order; the change booth', reverb: 'pool_hall',
    layers: [{ t: 'hum', gain: 0.4 }, { t: 'walla', talkers: 3, density: 0.3, excite: 0.5, gain: 0.35 }, { t: 'tex', noise: 'white', f: 1500, q: 3, am: 11, depth: 0.9, gain: 0.07 }], events: [['vendor.bell', 3.5, 0.2, 1.5, 2.1], ['billiard.click', 2.6, 0.3, 0.8, 0.95], ['impact.light', 7, 0.16, 1.1, 1.5], ['vendor.change', 15, 0.35, 0.95, 1.05], DOOR] },
  'interior.seoul_star': { note: 'Seoul Star Imports: a small wholesale room, boxes and tissue paper, the calculator', reverb: 'shop',
    layers: [{ t: 'hum', gain: 0.6 }, FAN], events: [['paper.crumple', 9, 0.26, 0.9, 1.15], ['foley.cloth', 12, 0.18, 0.95, 1.1], ['ui.move', 6, 0.14, 1.1, 1.25], DOOR] },
  'interior.kallis_salon': { ...RECIPES.fur_showroom, reverb: 'home', note: 'Kallis Fur Salon: carpet and pelts deaden the room, the cold vault behind the wall, a hanger now and then', events: [['foley.cloth', 13, 0.22, 0.8, 0.95], ['fence.rattle', 34, 0.05, 2.2, 2.5], PHONE] },
  'interior.beauty_shop': { note: 'the closed beauty shop: nobody, a tap that drips, the street behind the papered window', reverb: 'shop',
    layers: [{ t: 'tex', noise: 'brown', f: 110, q: 0.7, am: 0.11, depth: 0.4, gain: 0.09 }], events: [['drip', 6, 0.28, 0.95, 1.05]] },
  'interior.abend_bail': { note: 'Abend Bail Bonds: a desk, a telephone that means trouble, a fluorescent tube, one typewriter', reverb: 'office',
    layers: [{ t: 'hum', gain: 0.9 }, { ...FAN, gain: 0.06 }], events: [['ui.move', 0.9, 0.2, 0.85, 1], ['phone.ring', 38, 0.35, 0.92, 0.96], ['paper.crumple', 17, 0.2, 0.9, 1.1], DOOR] },
  'interior.taxi_bureau': { note: 'the Hack License Bureau: a line that waits, rubber stamps behind thick glass, forms', reverb: 'precinct',
    layers: [{ t: 'hum', gain: 0.35 }, { t: 'walla', talkers: 6, density: 0.4, excite: 0.1, gain: 0.35 }, { t: 'tex', noise: 'white', f: 1100, q: 4, am: 120, depth: 0.9, gain: 0.3 }, { t: 'tex', noise: 'white', f: 2400, q: 0.7, am: 0.08, depth: 0.2, gain: 0.05 }], events: [['impact.light', 2, 0.4, 1.5, 1.8], ['paper.crumple', 6, 0.2, 0.95, 1.15], ['foley.cloth', 8, 0.14, 0.9, 1.1], TYPING] },
  'interior.marty_back_room': { note: "Marty Glass's back room: a soldering bench's transformer, parts in tins, stock shifted on shelves", reverb: 'shop',
    layers: [{ t: 'tex', noise: 'white', f: 240, q: 6, am: 120, depth: 0.9, gain: 0.5 }, { t: 'tex', noise: 'white', f: 720, q: 5, am: 120, depth: 0.9, gain: 0.12 }, { ...FAN, gain: 0.14 }], events: [['fence.rattle', 12, 0.06, 2.4, 2.8], ['impact.light', 15, 0.16, 1.2, 1.6], ['foley.cloth', 21, 0.16, 0.9, 1.05]] },
  'interior.penn_south_delphine': { ...RECIPES.home, note: "Delphine's apartment on the 7th floor: prints drip in the bath, the iron ticks, a neighbor's radio; radiator in winter, box fan in summer", layers: [{ ...FRIDGE, gain: 0.05 }, { t: 'walla', talkers: 1, density: 0.6, excite: 0.3, gain: 0.16, lp: 500 }, { ...STEAM, gain: 0.018 }, { ...BOXFAN, gain: 0.1 }], events: [['drip', 7, 0.18, 1.1, 1.3], KNOCK(55, 0.3)] },
  'interior.varelas_apartment': { ...RECIPES.home, note: 'the Varelas apartment, eleven floors up: thick carpet, a mantel clock, the avenue far below', layers: [{ t: 'tex', noise: 'white', f: 2600, q: 5, am: 0.5, depth: 1, gain: 0.035 }, { t: 'tex', noise: 'brown', f: 120, q: 0.7, am: 0.09, depth: 0.35, gain: 0.12 }, { ...STEAM, gain: 0.01 }] },
  'interior.lisle_conference': { ...RECIPES.office, note: 'the conference room: a long table, the air handler, typing two doors away', layers: [{ t: 'tex', noise: 'pink', f: 210, q: 0.6, am: 0.12, depth: 0.15, gain: 0.32 }, { t: 'hum', gain: 0.12 }], events: [['ui.move', 1.3, 0.06, 0.8, 0.9], ['phone.ring', 95, 0.1, 0.9, 0.95]] },
  'interior.lisle_records': { ...RECIPES.office, note: 'the records room: steel shelves and paper swallow everything, one ballast buzzes', layers: [{ t: 'tex', noise: 'white', f: 480, q: 6, am: 120, depth: 0.9, gain: 0.06 }, { t: 'tex', noise: 'brown', f: 75, q: 0.8, am: 0.06, depth: 0.2, gain: 0.09 }], events: [['paper.crumple', 24, 0.14, 0.9, 1.05]] },
  'interior.arden_back_stairs': { note: 'the Arden\'s back stairs: the bar through the wall, the boiler below, pipes', reverb: 'stairwell', layers: [{ t: 'walla', talkers: 4, density: 0.5, excite: 0.1, gain: 0.34, lp: 300 }, { t: 'tex', noise: 'brown', f: 90, q: 0.9, am: 0.15, depth: 0.25, gain: 0.12 }], events: [['drip', 13, 0.2, 0.85, 1], KNOCK(24, 0.4)] },
  'interior.pennsylvania_service': { note: 'the Pennsylvania\'s service corridor: ventilation, a bare tube, crockery carts, the ballroom behind doors', reverb: 'stairwell', layers: [{ t: 'ac', seed: 33, gain: 0.8 }, { t: 'tex', noise: 'brown', f: 95, q: 0.8, am: 4.5, depth: 0.3, gain: 0.22 }, { t: 'walla', talkers: 6, density: 0.6, gain: 0.25, lp: 420 }], events: [['cart.rattle', 21, 0.25, 0.95, 1.15], ['food.plate', 14, 0.16, 0.9, 1.05]] },
  'interior.corwin_elevator_shaft': { note: 'the dead shaft: a draft up eleven floors, cables ticking against the rails, water a long way down', reverb: 'shaft', layers: [{ t: 'wind', seed: 51, gain: 0.35 }, { t: 'tex', noise: 'brown', f: 70, q: 1.2, am: 0.07, depth: 0.5, gain: 0.08 }], events: [['drip', 5, 0.3, 0.7, 0.85], ['impact.metal', 19, 0.08, 1.6, 2.1]] },
  'interior.passage_33rd': { note: 'the shut passage under W 33rd St: water, a dead stale air, trains shaking the wall far off', reverb: 'gc_lower', layers: [{ t: 'tex', noise: 'brown', f: 65, q: 0.8, am: 0.05, depth: 0.85, gain: 0.2 }, { t: 'wind', seed: 57, gain: 0.12 }, { t: 'tex', noise: 'white', f: 1700, q: 1.3, am: 6.5, depth: 0.8, gain: 0.035 }], events: [['drip', 2.4, 0.36, 0.75, 1.1], ['drip', 7, 0.2, 1.3, 1.5]] },
};

export function recipeFor(kind: string | null, id?: string | null): Recipe | null {
  if (id && HEROES[id]) return HEROES[id];
  if (!kind) return null;
  return RECIPES[kind] ?? null;
}
