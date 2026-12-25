/**
 * Counters that sell. content/shops.json says for which kinds of room each ordinary shop stands (`for`), and the engine gives every shop's counter
 * the shop of its room's kind (engine/ShopDoors.ts stocked). Two cases are ours: a counter inside a story room (a cigar stand in a lobby, a bar), known by
 * its name; and a room too shallow for a counter, where one orders from the waitress.
 */
import type { MarkerOut, SlotOut } from './spec';
import SHOPS from '../../content/shops.json';

const list = (SHOPS as { shops: { id: string; for?: string[] }[] }).shops, known = new Set(list.map((s) => s.id));
const forKind = new Map(list.flatMap((s) => (s.for ?? []).map((k) => [k, s.id] as [string, string])));
/** a story room's counter, by its name -> the kinds of ordinary shop it is like, the closest first */
const LIKE: [RegExp, string[]][] = [[/cigar|newspaper/i, ['office_lobby', 'newsstand']], [/\bnews\b/i, ['newsstand']], [/concession/i, ['cinema_lobby', 'newsstand']], [/^the bar$/i, ['bar']], [/flowers/i, ['florist']], [/liquors/i, ['liquor']], [/^the commuter's counter$/i, ['coffee_shop']]];
const SERVED = new Set(['diner', 'coffee_shop', 'bar', 'deli']);

export function stockCounters(kind: string, markers: MarkerOut[], slots: SlotOut[], unit: string) {
  if (SERVED.has(kind) && !markers.some((m) => m.type === 'shop')) { const w = slots.find((s) => s.role === 'waitress'); if (w) markers.push({ id: `${unit}:shop:0`, type: 'shop', x: w.x, y: w.y, z: w.z, name: 'the waitress' }); }
  if (kind !== 'hero') return;
  for (const m of markers) if (m.type === 'shop' && !(m.shop && known.has(m.shop))) { const id = LIKE.find(([re]) => re.test(m.name ?? ''))?.[1].map((k) => forKind.get(k)).find(Boolean); if (id) m.shop = id; }
}
