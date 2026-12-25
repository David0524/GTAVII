/**
 * What the city's ordinary shops sell: one counter for each kind of shop, its goods and words in content/shops.json under these ids (narrative's).
 * A counter whose id isn't written there yet gets none, so no prompt opens an empty shop.
 */
import type { MarkerOut, SlotOut } from './spec';
import SHOPS from '../../content/shops.json';

const known = new Set((SHOPS as { shops: { id: string }[] }).shops.map((s) => s.id));
const BY_KIND: Record<string, string> = {
  bodega: 'shop.city_bodega', deli: 'shop.city_deli', coffee_shop: 'shop.city_coffee_shop', diner: 'shop.city_diner', bar: 'shop.city_bar', liquor: 'shop.city_liquor', newsstand: 'shop.city_newsstand',
  office_lobby: 'shop.city_cigar_stand', cinema_lobby: 'shop.city_concession', pool_hall: 'shop.city_pool_hall', hardware: 'shop.city_hardware', florist: 'shop.city_florist',
};
/** counters in story rooms that sell the ordinary things, by the counter's name */
const BY_NAME: [RegExp, string][] = [[/cigar|newspaper/i, 'shop.city_cigar_stand'], [/\bnews\b/i, 'shop.city_newsstand'], [/concession/i, 'shop.city_concession'], [/^the bar$/i, 'shop.city_bar'], [/flowers/i, 'shop.city_florist'], [/liquors/i, 'shop.city_liquor'], [/^the commuter's counter$/i, 'shop.city_coffee_shop']];

/** Give a unit's counters their shop: the first customer's spot in a shop, or a named counter in a story room. */
export function stockCounters(kind: string, markers: MarkerOut[], slots: SlotOut[], unit: string) {
  // a room too shallow for a counter is served by its waitress: one orders from her
  if (BY_KIND[kind] && !markers.some((m) => m.type === 'shop')) { const w = slots.find((s) => s.role === 'waitress'); if (w) markers.push({ id: `${unit}:shop:0`, type: 'shop', x: w.x, y: w.y, z: w.z, name: 'the waitress' }); }
  for (const m of markers) {
    if (m.type !== 'shop' || (m.shop && known.has(m.shop))) continue;
    const id = kind === 'hero' ? BY_NAME.find(([re]) => re.test(m.name ?? ''))?.[1] : BY_KIND[kind];
    if (id && known.has(id)) m.shop = id;
  }
}
