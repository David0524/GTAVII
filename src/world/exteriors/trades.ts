/**
 * What a shop sells by the words on its sign, as the SHOP_KIND_ID its window is dressed with. Whoever hangs a name of their own over a bay asks here
 * (`dress[i].trade`, or `kindOfSign` for a door's kindId), so that a gym, a cleaner or a poultry shop never shows dresses. Kinds from 24 on are interiors'
 * newer ones; until their displays are in the tree the nearest older kind stands in.
 */
import { GOODS_CAT } from '../../interiors/shopKinds';
const NEW = GOODS_CAT.length > 24, since = (id: number, before: number) => (NEW ? id : before);
export const WHOLESALE = since(24, 21), SERVICES = since(25, 10), EMPTY = since(26, 13), CLOSING = since(27, 14), BOOKS = since(28, 12), RECORDS = since(29, 14);
/** first match wins: the narrow trades stand before the broad words */
const WORDS: [RegExp, number][] = [
  [/\b(gym|judo|karate|boxing|billiards?|pool hall|cue)\b/, 15], [/\b(liquors?|wines?|spirits)\b/, 11], [/\b(bar|tavern|grill|saloon|lounge|cocktails?|ales?|rail)\b/, 1],
  [/\b(launderette|laundromat|laundry|wash|cleaners?|cleaning|dry clean\w*|valet|martiniz\w*)\b/, 10], [/\b(barbers?|haircuts?|shaves?)\b/, 2], [/\b(beauty|hair|salon|wigs?|coiffures?|nails?)\b/, 3],
  [/\b(shoe repair|cobbler|heels?|soles?|shoe shine|shine)\b/, 16], [/\b(tailors?|alterations?|weavers?|reweaving|buttonholes?|pleating)\b/, 17], [/\b(pawn\w*|loans?)\b/, 14],
  [/\b(poultry|meats?|butcher|pork|provisions?|fish|seafood|bakery|bread|bagels?|pastry|produce|fruits?|vegetables?|grocer\w*|groceries|deli\w*|appetizing|dairy|eggs?|cheese|spices?|macaroni|ginseng|herbs?)\b/, 7], [/\b(bodega|superette|food ?market|supermarket)\b/, 4],
  [/\b(luncheonette|lunch\w*|coffee|donuts?|cafeteria|cafe|sandwich\w*|soda fountain|ice cream)\b/, 6], [/\b(diner|restaurant|pizza\w*|hamburgers?|frankfurters?|hot dogs?|chop house|steaks?|kitchen|chinese|noodles?|fountain)\b/, 8],
  [/\b(drugs?|drugstore|pharmacy|chemists?|cosmetics?|perfumes?|surgical)\b/, 23], [/\b(florists?|flowers?|plants?|ferns?|nursery)\b/, 9], [/\b(jewel\w*|diamonds?|watch\w*|gold|rings?)\b/, 22],
  [/\b(books?|bookshop|bibles?)\b/, BOOKS], [/\b(records?|discs?|45s|lps?)\b/, RECORDS], [/\b(news\w*|cigars?|cigarettes?|tobacco\w*|candy|stationer\w*|magazines?|smoke)\b/, 12],
  [/\b(hardware|locks?|keys?|locksmith|paints?|plumb\w*|electrical?|lumber|tools?|housewares?|lamps?|lighting)\b/, 21], [/\b(cameras?|photo\w*|radios?|tv|televisions?|hi-?fi|stereo|typewriters?)\b/, 14],
  [/\b(bank|savings|trust|travel|tours?|insurance|realty|real estate|printing|printers?|employment|agency|optician\w*|optical|dentists?|dental|notary|tax|driving|school|movers?|storage|messenger|trucking|van rental|freight|garage|truck repair|advertising|check cashing|embroidery school)\b/, SERVICES],
  [/\b(hotel|lobby|offices?|building|apartments)\b/, 13], [/\b(for rent|to let|store for lease|vacant)\b/, EMPTY], [/\b(closing|going out of business|liquidation|everything must go)\b/, CLOSING],
  [/\b(wholesale|jobbers?|imports?|importers?|exports?|trimmings?|buttons?|zippers?|threads?|laces?|ribbons?|textiles?|fabrics?|woolens?|silks?|cloth|remnants?|notions|findings|sewing|machines?|patterns?|hangers?|fixtures|rugs?|carpets?|linens?|luggage|pressing|belts?|linings?|sequins?|shoulder pads|labels?|boxes|beads?|scales?|pianos?|candles?|novelt\w*|flags?|trophies|souvenirs?|lanterns?|dolls?|toys?|sunglasses|party goods|supply|supplies|supplier|distributors?|mfg|co\. inc)\b/, WHOLESALE],
  [/\b(dress(es)?|coats?|suits?|shirts?|sportswear|furs?|frocks?|gowns?|blouses?|skirts?|juniors|lingerie|hosiery|hats?|millinery|ties|clothes|clothing|apparel|fashions?|menswear|boutique|slacks|bridals?|sweaters?|knits?|knitwear|uniforms?|robes?|raincoats?|girdles?|gloves|men's wear|costumes?|umbrellas?|handbags?|pocketbooks?)\b/, 5], [/\b(shoes?|footwear|boots?)\b/, 16],
];
/** 0 when the words say nothing about goods: a bay then shows what a shop nobody named would */
export function kindOfSign(text: string): number { const t = text.toLowerCase().replace(/[^a-z0-9.' -]+/g, ' '); return WORDS.find(([re]) => re.test(t))?.[1] ?? 0; }
