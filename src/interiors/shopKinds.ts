/**
 * Shop kinds for window displays, pure (no three, no DOM): importable from engine's hero worker (exteriors' facade
 * builder). goodsAtlas.ts re-exports these.
 */
/** per SHOP_KIND_ID: 0 none, 1 bottles, 2 cans and boxes, 3 dress forms and hats, 4 cakes, 5 flowers, 6 magazines,
 *  7 radios and cameras, 8 shoes, 9 toys, 10 jewelry */
export const GOODS_CAT = [2, 1, 1, 3, 2, 3, 4, 2, 4, 5, 0, 1, 6, 0, 7, 0, 8, 3, 0, 9, 2, 2, 10, 1];

/** For exteriors, when laying out bays: a shop kind for a bay with no slice kind, seeded, and never the same window-display
 *  category as the previous bay (oversight v4.2: "bays 1 and 2 share the box-tower hero"). Pass the previous bay's kind
 *  id (0 if none); returns a SHOP_KIND_ID. One kind per display category, so a reroll always changes the hero. */
export const FALLBACK_KINDS = [4, 5, 11, 14, 16, 22, 12, 9, 8];
export function fallbackShopKind(seed: number, prevKind = 0): number {
  const n = FALLBACK_KINDS.length, prevCat = GOODS_CAT[prevKind] ?? -1;
  let i = Math.floor((((Math.sin(seed * 12.9898 + 61) * 43758.5453) % 1) + 1) % 1 * n);
  for (let q = 0; q < n && GOODS_CAT[FALLBACK_KINDS[i]] === prevCat; q++) i = (i + 1) % n;
  return FALLBACK_KINDS[i];
}
