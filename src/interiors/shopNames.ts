/**
 * Which shop is behind this door: one list that the board over the shop, the line in its window, the mapped room behind the glass, the map and the
 * prompt at the counter all read (oversight, 25 Dec: "Krause Hardware" hung over a coffee shop). Planned here from the room index and narrative's
 * content/signs_*.json; written to public/data/interiors/shopfronts.json by tools/interiors/shopfronts.ts. Pure: no DOM, no files.
 *
 * In this order: a story room's own name; a shop narrative has put in that house (mapIds); a shop narrative has written for that street and trade, each
 * hung once; or a name made here, a proprietor and a trade. No proprietor's name twice within APART meters; bare trade words (LIQUORS) may repeat.
 */
import type { BuildingIdx, UnitRec } from './indexFormat';
import { SLICE, sliceUnit } from './slice';

export const APART = 300;
export interface WrittenShop { id: string; address?: string; mapIds?: number[]; trade?: string; sign?: string; name?: string; storefront?: string; street?: string; window?: string; hours?: [string, string]; days?: string }
export interface Shopfront {
  /** the room behind the door (interiors index), or null: only a sign and a window, the door stays shut */
  unit: string | null; /** the house (map id) */ b: number;
  /** what it sells, an interiors kind: board, window and room agree on it */
  kind: string; /** the board */ name: string; /** one line on the glass */ window?: string;
  hours?: [string, string]; days?: string;
  /** the middle of its front on the street, which way it looks (yaw: sin, cos), how wide it is */
  x: number; z: number; yaw: number; w: number; door?: [number, number];
  /** the bays of exteriors' fronts it stands behind: [front id, face, first bay, last bay] */
  bays?: [string, number, number, number][];
  /** where the name comes from: an id of content/signs_*.json, 'story' or 'made' */
  from: string }

/** narrative's trades in our kinds of room; the first that fits. Trades with no room of their own (wigs, lamps ...) get none: they keep a window only */
const TRADES: [RegExp, string][] = [[/frankfurter|hamburger|roast beef|lunch|cafeteria|coffee, s|sandwich|tearoom|pizza and coffee|coffee shop|donut/, 'coffee_shop'], [/bank/, ''], [/bar\b|grill|tavern|go-go/, 'bar'], [/restaurant|diner|pizza/, 'diner'], [/liquor|wine/, 'liquor'], [/deli|appetizing|cheese|butcher|macaroni/, 'deli'], [/grocery|bodega|fruit|produce|supermarket|spices/, 'bodega'],
  [/cigar|tobac|news|stationery|candy|souvenir|cards/, 'newsstand'], [/shoe (repair|shine)/, 'shoe_repair'], [/barber/, 'barber'], [/beauty|hair/, 'beauty'], [/laundry|laundromat/, 'laundromat'], [/tailor|dry cleaner|cleaner/, 'tailor'], [/^hardware|hardware$|paint|locksmith|cutlery|plumb|housewares/, 'hardware'], [/pawn/, 'pawn'], [/^flowers|florist$|^florist|plants|nursery/, 'florist'],
  [/\bfurs?\b|skins/, 'fur_showroom'], [/men's|coats|suits|dresses|clothes|sportswear|hosiery|shirts|neckties|jackets|army/, 'clothing']];
export const kindOfTrade = (t = ''): string | null => { const s = t.toLowerCase(); for (const [re, k] of TRADES) if (re.test(s)) return k || null; return null; };
/** kinds near enough that a board of the one may hang over a room of the other */
const NEAR: Record<string, string[]> = { coffee_shop: ['diner'], diner: ['coffee_shop'], deli: ['bodega'], bodega: ['deli'], garment_showroom: ['clothing'], clothing: ['garment_showroom'] };

const WORDS: Record<string, string[]> = {
  bar: ['BAR & GRILL', 'TAVERN', 'COCKTAILS', 'CAFE'], liquor: ['LIQUORS', 'WINES & LIQUORS'], diner: ['LUNCHEONETTE', 'RESTAURANT', 'DINER'], coffee_shop: ['COFFEE SHOP', 'LUNCHEONETTE', 'DONUTS'], deli: ['DELICATESSEN', 'DELI · HEROS', 'APPETIZING'], bodega: ['GROCERY', 'BODEGA', 'FRUITS & VEGETABLES'],
  barber: ['BARBER SHOP', 'HAIRCUTS'], beauty: ['BEAUTY SALON', 'HAIR STYLIST', 'BEAUTY PARLOR'], tailor: ['TAILOR', 'CLEANERS', 'ALTERATIONS'], laundromat: ['LAUNDROMAT', 'WASH & DRY'], shoe_repair: ['SHOE REPAIR', 'SHOE REPAIR · SHINE'], hardware: ['HARDWARE', 'HARDWARE · PAINTS', 'LOCKSMITH · KEYS'], pawn: ['LOANS', 'PAWNBROKER'],
  clothing: ["MEN'S WEAR", 'DRESSES', 'SPORTSWEAR'], florist: ['FLORIST', 'FLOWERS'], newsstand: ['NEWS · CIGARS', 'STATIONERY · NEWS', 'CANDY · CIGARS'], pool_hall: ['BILLIARDS', 'BILLIARD ACADEMY'], gym: ['GYM', 'BOXING · GYM'], garage: ['GARAGE', 'PARKING'], garment_showroom: ['DRESSES · WHOLESALE', 'SAMPLES', 'TRIMMINGS'], fur_showroom: ['FURS', 'FURS · WHOLESALE'], sro: ['HOTEL · ROOMS'], hotel_lobby: ['HOTEL'], cinema_lobby: [] };
/** first names and common surnames; no real business is meant */
const OWNERS = ["SAL'S", "TONY'S", 'MORRIS', 'KAPLAN', "ROSA'S", "LEE'S", "DUFFY'S", "NICK'S", 'ESPOSITO', 'SANTOS', "O'NEILL'S", 'FINKEL', "MARTY'S", "CARMEN'S", 'WONG', 'VITALE', "HERMAN'S", "GUS'S", 'RIVERA', 'KOVACS', "MAX'S", "LOU'S", 'PAPPAS', 'BRODY', "DELIA'S", 'HARTIGAN', "IRV'S", 'MOLNAR', "PEARL'S", 'QUILES', 'ROTH', "STELLA'S", 'TORRES', "VIC'S", 'WEISS', "ABE'S", 'CORRIGAN', 'DIAZ', "FRANK'S", 'GALLO', "HELEN'S", 'LOPEZ', 'MEYERS', "PAT'S", 'RUSSO', "SID'S", 'TOTH', 'YEE'];

const hash = (seed: number, k: number) => { let x = Math.imul(seed ^ (k * 0x9e3779b9), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
const street = (s = '') => s.split(/[,\/]/)[0].toLowerCase().replace(/\bstreet\b|\bst\b\.?/g, '').replace(/\bavenue\b|\bave\b\.?/g, 'av').replace(/\bwest\b|\bw\b/g, 'w').replace(/\beast\b|\be\b/g, 'e').replace(/fifth/g, '5th').replace(/sixth|avenue of the americas/g, '6th').replace(/seventh/g, '7th').replace(/eighth/g, '8th').replace(/ninth/g, '9th').replace(/tenth/g, '10th').replace(/[^a-z0-9]+/g, ' ').trim();
const SHOP = (k: string) => k in WORDS && k !== 'cinema_lobby';

export function planShopfronts(buildings: BuildingIdx[], streets: string[], written: WrittenShop[], story: Map<string, string>, /** the names given last time, by room: kept while they still fit, so that one new shop does not rename the city */ prior = new Map<string, string>()): { fronts: Shopfront[]; unplaced: WrittenShop[] } {
  const fronts: Shopfront[] = [], hung: { name: string; x: number; z: number }[] = [], done = new Set<string>(), used = new Set<string>();
  const free = (name: string, x: number, z: number) => !hung.some((h) => h.name === name && Math.hypot(h.x - x, h.z - z) < APART);
  const text = (w: WrittenShop) => (w.sign ?? w.storefront ?? w.name ?? '').trim();
  const add = (b: BuildingIdx, u: UnitRec, kind: string, name: string, from: string, w?: WrittenShop) => {
    const x = u.ox + u.ux * u.w / 2, z = u.oz + u.uz * u.w / 2, s = sliceUnit(u), bays: [string, number, number, number][] = []; done.add(u.id); hung.push({ name, x, z });
    if (s) { const n = (f: number) => { const q = SLICE[s.hero].faces[f]; return (q.edges ? q.edges.length : Math.round((Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) - 2 * q.margin) / q.bay) + 1) - 1; }; for (const d of [{ face: s.def.face, from: s.def.from, to: s.def.to }, ...(s.def.sees ?? [])]) bays.push([s.hero, d.face, Math.max(0, d.from), Math.min(n(d.face) - 1, d.to)]); }
    const hours = w?.hours ?? u.hours; fronts.push({ unit: u.id, b: b.id, kind, name, ...(w?.window ? { window: w.window } : {}), ...(hours ? { hours } : {}), ...(w?.days ? { days: w.days } : {}), x: +x.toFixed(2), z: +z.toFixed(2), yaw: +Math.atan2(-u.nx, -u.nz).toFixed(4), w: u.w, door: [+(u.ox + u.ux * u.door.t).toFixed(2), +(u.oz + u.uz * u.door.t).toFixed(2)], ...(bays.length ? { bays } : {}), from }); };
  const shops = buildings.flatMap((b) => b.units.filter((u) => u.kind === 'hero' || SHOP(u.kind)).map((u) => ({ b, u })));
  // 1 the story's rooms
  for (const { b, u } of shops) if (u.kind === 'hero') { const id = (u as { hero?: string }).hero ?? u.id, w = written.find((q) => q.mapIds?.includes(b.id) && STORY_SIGN[id] === q.id); if (w) { add(b, u, 'hero', text(w), w.id, w); used.add(w.id); } else { const o = STORY_SHOP[id], n = o?.name ?? story.get(id); if (n) add(b, u, 'hero', n.toUpperCase(), 'story', o); } }
  for (const { b, u } of shops) { const o = UNIT_SHOP[u.id]; if (o && !done.has(u.id)) add(b, u, u.kind, o.name!, o.id, o); }
  // 2 what narrative put into a house, 3 what it wrote for a street
  const place = (w: WrittenShop, list: typeof shops) => { const k = kindOfTrade(w.trade), name = text(w); if (!k || !name || used.has(w.id)) return; for (const kinds of [[k], NEAR[k] ?? []]) { const at = list.filter(({ u }) => !done.has(u.id) && kinds.includes(u.kind) && free(name, u.ox, u.oz)).sort((p, q) => hash(p.u.seed, 3) - hash(q.u.seed, 3))[0]; if (at) { add(at.b, at.u, at.u.kind, name, w.id, w); used.add(w.id); return; } } };
  const inHouse = new Map<number, typeof shops>(); for (const s of shops) (inHouse.get(s.b.id) ?? inHouse.set(s.b.id, []).get(s.b.id)!).push(s);
  for (const w of written) for (const id of w.mapIds ?? []) place(w, inHouse.get(id) ?? []);
  const onStreet = new Map<string, typeof shops>(); for (const s of shops) { const q = street(streets[s.u.street]); (onStreet.get(q) ?? onStreet.set(q, []).get(q)!).push(s); }
  for (const w of written) if (!w.mapIds?.length && w.street) place(w, onStreet.get(street(w.street)) ?? []);
  // 4 the rest: a proprietor and a trade, tried until the name is free within APART
  const near = (name: string, x: number, z: number) => hung.some((h) => (h.name === name && name.includes(' ') || h.name.split(' ')[0] === name.split(' ')[0] && OWNER_NAMES.has(name.split(' ')[0])) && Math.hypot(h.x - x, h.z - z) < APART);
  for (const { b, u } of shops) { const n = prior.get(u.id); if (!n || done.has(u.id) || u.kind === 'hero') continue; const w = WORDS[u.kind].find((q) => n === q || n.endsWith(' ' + q) && OWNER_NAMES.has(n.slice(0, -q.length - 1))); if (w && (n === w || !near(n, u.ox + u.ux * u.w / 2, u.oz + u.uz * u.w / 2))) add(b, u, u.kind, n, 'made'); }
  for (const { b, u } of shops) if (!done.has(u.id) && u.kind !== 'hero') { const W = WORDS[u.kind], x = u.ox + u.ux * u.w / 2, z = u.oz + u.uz * u.w / 2, k0 = Math.floor(hash(u.seed, 11) * W.length), o0 = Math.floor(hash(u.seed, 13) * OWNERS.length); let name = W[k0];
    if (hash(u.seed, 12) < 0.72) for (let q = 0; q < OWNERS.length; q++) { const t = `${OWNERS[(o0 + q) % OWNERS.length]} ${W[k0]}`; if (t.length <= 24 && !hung.some((h) => h.name.split(' ')[0] === t.split(' ')[0] && Math.hypot(h.x - x, h.z - z) < APART)) { name = t; break; } }
    add(b, u, u.kind, name, 'made'); }
  // what narrative put into a house that has no such room: a board and a window, the door shut
  const unplaced = written.filter((w) => !used.has(w.id));
  return { fronts, unplaced };
}
/** story rooms narrative wrote a new board for */
export const STORY_SIGN: Record<string, string> = { 'interior.mad_telegraph': 'shopsign.east_frankly_orange' };
/** story rooms whose board narrative gave in a message, until it stands in content/signs_*.json */
export const STORY_SHOP: Record<string, WrittenShop> = { 'interior.western_reunion': { id: 'story', name: 'WESTERN REUNION', window: 'TELEGRAMS · MONEY ORDERS · KEEP IT TO TEN WORDS', days: 'mon-sat' }, 'interior.teletrack': { id: 'story', name: 'EIGHTH AVENUE TELEHOOF' } };
/** ordinary shops that are a business of the script (content/businesses.json), by unit: the place it names has one shop of that trade */
export const UNIT_SHOP: Record<string, WrittenShop> = { b1294u1: { id: 'biz.penny_lantern', name: 'PENNY LANTERN DINER', window: 'BREAKFAST ALL DAY' } };
export const OWNER_NAMES = new Set(OWNERS);
