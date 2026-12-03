/**
 * Which modelled garment kit (public/characters/rbg, MakeHuman CC0/CC-BY) draws a generated outfit,
 * for crowd templates (vertex-coloured from the outfit's own fabrics) and, later, the near ring.
 * The kits are the leads' geometry; colours come from the outfit, so a navy-suit kit dresses any
 * suited pedestrian in any period colour. Outfits with no matching kit keep our procedural pieces.
 */
import type { Outfit } from './outfit';
import type { GarmentStyle } from '../build/garmentFit';
import { lin } from '../build/garments';

export interface KitChoice { id: string; keep: number[]; style: GarmentStyle }
/** every kit the crowd may use (the factory preloads their geometry) */
export const CROWD_KITS = ['mh_nick_suit', 'mh_teddy_suit', 'mh_teddy_sportcoat', 'mh_teddy_shirtsleeves', 'mh_delphine_dress', 'mh_delphine_coat', 'mh_delphine_suit', 'mh_women_top_slacks', 'mh_women_top_skirt', 'mh_women_knit_slacks', 'mh_women_jacket_skirt', 'mh_women_knit_jacket_skirt'];

export function kitFor(o: Outfit, sex: number, seed: number): KitChoice | null {
  if (o.uniform) return null; // uniforms keep their own construction (badges, belts)
  const male = sex >= 0.5, outer = o.outer?.kind ?? null, flare = { flare: 0.03 };
  if (male) {
    if (outer === 'suitJacket') return { id: seed % 3 === 0 ? 'mh_teddy_suit' : 'mh_nick_suit', keep: [], style: { ...flare, lapel: 1.6, vDepth: 0.03, collarPoint: 0.018 } };
    if (outer === 'sportCoat' || outer === 'leisureJacket') return { id: 'mh_teddy_sportcoat', keep: [], style: flare };
    if (!outer && o.bottom.kind === 'trousers' && ['dressShirt', 'knitPolo', 'tee', 'printShirt', 'workShirt'].includes(o.top.kind)) return { id: 'mh_teddy_shirtsleeves', keep: [], style: flare };
    return null;
  }
  if (outer === 'trench' || outer === 'raincoat' || outer === 'overcoat') return o.bottom.kind === 'trousers' || o.bottom.kind === 'jeans' ? { id: 'mh_delphine_coat', keep: [2], style: { ...flare, legEase: 0.035, skirt: 1 } } : null;
  if (outer === 'suitJacket' && o.bottom.kind === 'trousers') return { id: 'mh_delphine_suit', keep: [], style: { flare: 0.04, lapel: 1.6, vDepth: 0.03 } };
  if (!outer && o.dress) return { id: 'mh_delphine_dress', keep: [], style: { skirt: 1, drape: 1 } };
  // a jacket over a skirt (CC0 Toigo women's suit); a cardigan over a skirt or a dress takes the same cut in a knit
  // (the procedural cardigan read as an inflated shell over a stiff flared skirt: oversight, cast close-ups)
  if (outer === 'suitJacket' || outer === 'sportCoat' || outer === 'leisureJacket') { if (o.bottom.kind === 'skirt' || o.dress) return { id: 'mh_women_jacket_skirt', keep: [], style: {} }; }
  if (outer === 'cardigan' && (o.bottom.kind === 'skirt' || o.dress)) return { id: 'mh_women_knit_jacket_skirt', keep: [], style: {} };
  // everyday separates (CC0 toigo pieces): a top over slacks or jeans, a top with a full skirt, a knit over slacks
  if (!outer || outer === 'cardigan' || outer === 'vest') {
    const knit = o.top.kind === 'sweater' || o.top.kind === 'turtleneck';
    const tops = ['blouse', 'tee', 'shell', 'knitPolo', 'printShirt', 'dressShirt', 'workShirt'];
    if ((o.bottom.kind === 'trousers' || o.bottom.kind === 'jeans') && !outer) return knit ? { id: 'mh_women_knit_slacks', keep: [], style: { flare: 0.04, drape: 0.7 } } : tops.includes(o.top.kind) ? { id: 'mh_women_top_slacks', keep: [], style: { flare: 0.04, drape: 0.7 } } : null;
    if (o.bottom.kind === 'skirt' && !outer && tops.includes(o.top.kind)) return { id: 'mh_women_top_skirt', keep: [], style: { skirt: 1, drape: 0.7 } };
  }
  return null;
}

/** Linear colour per tint slot from the outfit's fabrics (1 top, 2 bottom, 3 outer, 5 tie); null keeps the kit's own texture colour. */
export function outfitSlotColour(o: Outfit) {
  return (slot: number): [number, number, number] | null => {
    const f = slot === 1 ? o.top.fabric : slot === 2 ? o.bottom.fabric : slot === 3 ? (o.outer?.fabric ?? o.top.fabric) : slot === 5 ? o.tie : null;
    return f ? lin(f.color) : null;
  };
}

const PATTERN_KIT: Record<string, number> = { houndstooth: 2, plaid: 3, check: 4, pinstripe: 5, floral: 6, paisley: 6, geometric: 7 };
/** Woven or printed pattern per tint slot (kits/rbGarment.ts material): id and the second colour, or null for solid. */
export function outfitSlotPattern(o: Outfit) {
  return (slot: number): { id: number; c2: [number, number, number] } | null => {
    const f = slot === 1 ? (o.dress ? o.bottom.fabric : o.top.fabric) : slot === 2 ? o.bottom.fabric : slot === 3 ? o.outer?.fabric ?? null : null;
    const id = f ? PATTERN_KIT[f.pattern] : undefined;
    return f && id ? { id, c2: lin(f.color2 ?? f.color) } : null;
  };
}
