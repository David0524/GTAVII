/**
 * Street archetypes that are one written person (content/npc_archetypes: a name, an age, "the ..."), not a type of person. The sim gives
 * every archetype a random seed, so Carla the fit model or the parish priest came out as anybody: any sex, any age, any clothes.
 *   ONE: a fixed seed (sex, age and build as the sheet says) and the clothes from its text, in words outfitFromText reads. No text:
 *        the archetype's own uniform preset dresses them.
 *   KIND: several at once, or met again and again: a different body each time, held to the sheet's sex and age.
 * The crowd's build worker never sees narrative's files, so the text is repeated here. A sheet that changes must be changed here too.
 */
import { generateAppearance } from './body/appearance';
import { refused, TALL, YOUNG_HAIR } from './body/adult';

export interface WrittenPerson { seed: number; sex: 0 | 1; /** the ages the text allows */ age: [number, number]; wear?: string }
const F = 0, M = 1;
export const ONE: Record<string, WrittenPerson> = {
  fit_model: { seed: 59941, sex: F, age: [34, 34] }, club_newcomer: { seed: 59134, sex: F, age: [34, 36] },
  fare_runner: { seed: 5038, sex: M, age: [30, 48], wear: 'white short-sleeve shirt, grey trousers, worn oxfords' },
  // two people everybody works on (the look critic's ref_person views): never sent into the street by the sim
  reference_man: { seed: 70919, sex: M, age: [44, 46], wear: 'grey suit, pale blue shirt, maroon tie, black oxfords' },
  reference_woman: { seed: 77892, sex: F, age: [39, 42], wear: 'green dress, cream jacket, black pumps' },
  lisle_driver: { seed: 5072, sex: M, age: [32, 45], wear: 'charcoal suit, white shirt, black tie, black oxfords' },
  kallis_driver: { seed: 5138, sex: M, age: [30, 50], wear: 'black suit, white shirt, no tie, sunglasses, black loafers' },
  hired_firebug: { seed: 5176, sex: M, age: [30, 50], wear: 'navy work shirt, brown trousers, newsboy cap, work boots' },
  rental_agent: { seed: 5215, sex: M, age: [30, 50], wear: 'brown suit, white shirt, clip-on tie, brown loafers' },
  ticker_editor: { seed: 5255, sex: M, age: [45, 60], wear: 'white shirt with rolled sleeves, black tie, charcoal trousers, black oxfords' },
  night_watchman: { seed: 5338, sex: M, age: [50, 68] },
  bookie_runner: { seed: 5376, sex: M, age: [28, 45], wear: 'green polo shirt, brown trousers, fedora, racing form, brown loafers' },
  claimant: { seed: 5413, sex: M, age: [35, 55], wear: 'tan polo shirt, brown trousers, sneakers' },
  contractor: { seed: 5508, sex: M, age: [38, 58], wear: 'white short-sleeve shirt, brown trousers, hard hat, brown work boots' },
  fence: { seed: 5547, sex: M, age: [35, 55], wear: 'brown overcoat, grey trousers, brown loafers' },
  landlord_absentee: { seed: 5585, sex: M, age: [45, 60], wear: 'pale blue leisure suit, white shirt, open collar, white loafers' },
  editor_brother_in_law: { seed: 5625, sex: M, age: [42, 58], wear: 'navy blazer, white shirt, red tie, grey trousers, black loafers' },
  club_hatcheck: { seed: 17009, sex: F, age: [28, 45], wear: 'black dress, black pumps' },
  club_maid: { seed: 20839, sex: F, age: [35, 58], wear: 'grey dress, white apron, black loafers' },
  kafeneio_widow: { seed: 5819, sex: F, age: [62, 76], wear: 'black dress, black cardigan, black handbag, black oxfords' },
  parish_priest: { seed: 5876, sex: M, age: [50, 68], wear: 'black suit, black shirt, no tie, straw hat, black oxfords' },
  show_groom: { seed: 5920, sex: M, age: [50, 59], wear: 'plaid work shirt with rolled sleeves, brown trousers, flat cap, brown boots' },
  atlas_thief: { seed: 6577, sex: M, age: [75, 78], wear: 'tan raincoat, grey trousers, brown oxfords' },
  butcher: { seed: 6622, sex: M, age: [50, 59], wear: 'white smock, grey trousers, black work boots' },
  cab_mechanic: { seed: 6687, sex: M, age: [40, 49], wear: 'navy work shirt, navy trousers, black work boots' },
  cartoonist: { seed: 6750, sex: M, age: [50, 59], wear: 'white shirt with rolled sleeves, brown trousers, brown loafers' },
  chess_hustler: { seed: 7593, sex: M, age: [70, 72], wear: 'brown cardigan, white shirt, grey trousers, cigar, brown oxfords' },
  chess_shill: { seed: 10107, sex: F, age: [40, 49], wear: 'cream blouse, navy slacks, sunglasses, tan sandals' },
  doorman: { seed: 7780, sex: M, age: [60, 69] },
  fashion_photographer: { seed: 7869, sex: M, age: [50, 59], wear: 'black turtleneck, black trousers, black boots' },
  importer: { seed: 38078, sex: F, age: [50, 59], wear: 'blue smock, white blouse, black slacks, black loafers' },
  laundry_customer: { seed: 8021, sex: M, age: [40, 49], wear: 'blue work shirt, brown trousers, brown work boots' },
  laundry_swapper: { seed: 37594, sex: F, age: [36, 36], wear: 'black turtleneck, navy slacks, red scarf over hair, tan sandals' },
  librarian: { seed: 24150, sex: F, age: [40, 49], wear: 'grey cardigan, white blouse, brown skirt, glasses, brown loafers' },
  milliner: { seed: 8341, sex: F, age: [60, 69], wear: 'navy dress, black oxfords' },
  photo_assistant: { seed: 39426, sex: F, age: [35, 35], wear: 'white t-shirt, denim jeans, sneakers' },
  plumber_visitor: { seed: 8415, sex: M, age: [30, 39], wear: 'grey work shirt, grey trousers, brown work boots' },
  process_server: { seed: 10064, sex: F, age: [40, 49], wear: 'tan raincoat, brown slacks, brown oxfords' },
  proposer: { seed: 8498, sex: M, age: [30, 39], wear: 'navy suit, white shirt, maroon tie, black oxfords' },
  rail_buff: { seed: 8551, sex: M, age: [70, 77], wear: 'blue work shirt, grey trousers, newsboy cap, black oxfords' },
  served_man: { seed: 8722, sex: M, age: [50, 59], wear: 'white undershirt, grey trousers, black oxfords' },
  sign_painter: { seed: 8985, sex: M, age: [70, 77], wear: 'white work shirt, white trousers, brown work boots' },
  stoop_husband: { seed: 9059, sex: M, age: [40, 49], wear: 'white undershirt, brown trousers, newspaper, brown loafers' },
  stoop_wife: { seed: 18948, sex: F, age: [40, 49], wear: 'blue house dress, pink headscarf, tan sandals' },
};
export const KIND: Record<string, { sex?: 0 | 1; age: [number, number]; /** no loose or soft haircut: a seller with a heavy fringe looked fifteen in his stand (oversight, 25 Dec) */ tidy?: boolean; /** at an adult place: TALL and thirty-three or older (adult.ts) */ tall?: boolean }> = {
  news_vendor: { age: [45, 78], tidy: true }, vendor: { age: [38, 74], tidy: true }, cart_vendor: { age: [38, 74], tidy: true }, shoeshine: { sex: M, age: [45, 74], tidy: true }, flower_seller: { age: [38, 74], tidy: true }, peddler: { age: [38, 74], tidy: true }, grocer: { age: [40, 74], tidy: true },
  stickup_man: { sex: M, age: [28, 48] },
  prentiss_mover: { sex: M, age: [28, 48] },
  carrier_muscle: { sex: M, age: [28, 50] },
  lonnie_crew: { sex: M, age: [28, 55] },
  mugger: { sex: M, age: [25, 38] },
  bike_snatcher: { sex: M, age: [25, 29] },
  mug_victim: { sex: M, age: [42, 60] },
  pickpocket: { sex: M, age: [40, 49] },
  pickpocket_partner: { sex: F, age: [30, 39] },
  window_neighbor: { age: [50, 59] },
  beat_cop: { sex: M, age: [25, 58] },
  park_sleeper: { sex: M, age: [40, 72] },
  club_waitress: { sex: F, age: [38, 58], tall: true },
  strip_worker: { sex: F, age: [38, 58], tall: true },
  'occupant.counterman': { sex: M, age: [35, 66] }, 'occupant.cook': { sex: M, age: [35, 64] }, 'occupant.barber': { sex: M, age: [38, 70] }, 'occupant.doorman': { sex: M, age: [40, 66] },
  'occupant.waitress': { sex: F, age: [40, 62] },
  // guests who sit across from the player: nobody whose age is a question
  'occupant.customer_counter': { age: [40, 80] }, 'occupant.customer_booth': { age: [40, 80] }, 'occupant.public_bar': { age: [40, 80], tall: true },
};
const key = (a: string | undefined) => (a ?? '').toLowerCase().replace(/^npc\./, '');
export const writtenPerson = (archetype: string | undefined): WrittenPerson | undefined => ONE[key(archetype)];
const found = new Map<string, number>();
/** The seed that builds an archetype's body: the written person's own, a kind's first fitting one at or after the given seed, else the seed itself. */
export function personSeed(archetype: string | undefined, seed: number): number {
  const k = key(archetype), one = ONE[k]; if (one) return one.seed;
  const kind = KIND[k]; if (!kind) return seed;
  const id = `${k}:${seed}`, had = found.get(id); if (had !== undefined) return had;
  let s = seed >>> 0;
  for (let i = 0; i < 400; i++, s = (seed + Math.imul(i, 0x9e3779b1)) >>> 0) { const a = generateAppearance(s); if ((kind.sex === undefined || (a.sex >= 0.5) === (kind.sex === M)) && a.age >= kind.age[0] && a.age <= kind.age[1] && !refused(a) && !(kind.tall && a.stature < TALL) && !(kind.tidy && YOUNG_HAIR.test(a.hair.style))) break; }
  if (found.size > 500) found.clear();
  found.set(id, s); return s;
}
