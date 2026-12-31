/**
 * Shop kinds for window displays, pure (no three, no DOM): importable from engine's hero worker (exteriors' facade
 * builder). goodsAtlas.ts re-exports these.
 */
/** the display trade of each SHOP_KIND_ID (goodsWindow.ts): 0 none, 1 bottles, 2 groceries, 3 clothes, 4 bakery and lunch, 5 flowers, 6 newsstand,
 *  7 radios and cameras, 8 shoes, 9 toys, 10 jewelry, 11 hardware, 12 wholesale, 13 books, 14 records, 15 services, 16 drugstore, 17 men's wear */
export const GOODS_CAT = [2, 0, 16, 16, 2, 3, 4, 2, 4, 5, 15, 1, 6, 0, 7, 0, 8, 3, 0, 9, 6, 11, 10, 16, 12, 15, 0, 3, 13, 14, 17];
/** a shop has this many window displays: floor(seed * 4). Whoever lays out a front never gives one kind the same one twice */
export const WINDOW_VARIANTS = 4;
export const KIND_EMPTY = 26, KIND_CLOSING = 27;

/** For exteriors, when laying out bays: a shop kind for a bay with no known business, seeded, never the same trade as the previous bay. Pass the
 *  previous bay's kind id (0 if none); returns a SHOP_KIND_ID. No food among them: food only where food is sold (narrative, 24 Dec). */
export const FALLBACK_KINDS = [24, 25, 16, 27, 14, 24, 17, 26, 28, 25, 22];
export function fallbackShopKind(seed: number, prevKind = 0): number {
  const n = FALLBACK_KINDS.length, prevCat = GOODS_CAT[prevKind] ?? -1;
  let i = Math.floor((((Math.sin(seed * 12.9898 + 61) * 43758.5453) % 1) + 1) % 1 * n);
  for (let q = 0; q < n && GOODS_CAT[FALLBACK_KINDS[i]] === prevCat; q++) i = (i + 1) % n;
  return FALLBACK_KINDS[i];
}
