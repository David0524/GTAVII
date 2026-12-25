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
export const CROWD_KITS = ['mh_uniform_patrol', 'mh_women_top_slacks', 'mh_women_top_skirt', 'mh_women_knit_slacks',
  // draped (hungKit)
  'mh_teddy_khaki', 'mh_nick_navy', ...['longshirt', 'longshirt_tie', 'rolled', 'shirt_tie', 'shirt_out', 'bowtie', 'polo', 'tee', 'sportcoat', 'blouson', 'cardigan', 'smock', 'overcoat',
    'blouse_slacks', 'blouse_skirt', 'shift', 'shirtwaist', 'cardigan_dress', 'cardigan_skirt', 'wsuit', 'wsuit_slacks', 'wcoat', 'wcoat_slacks', 'wsmock', 'wsmock_slacks'].map((k) => `mh_h_${k}`)];

/**
 * Uniform kits (docs/plans/characters_uniform_kits.md, police and guard first): the shirt-and-trousers kits (CC0 Toigo /
 * Namuhekam pieces, already the leads' and the crowd's), tinted from the uniform's fabrics: light-blue shirt and navy
 * trousers and tie for the police, grey for guards. Cap, badge plate and nightstick stay ours (accessories). Straight
 * legs (the uniform cap, outfit.ts). Other uniforms keep our pieces until their kits are built. ?nouniformkit to compare.
 */
export function uniformKit(o: Outfit, sex: number): KitChoice | null {
  if (typeof location !== 'undefined' && location.search.includes('nouniformkit')) return null;
  if ((o.uniform !== 'police' && o.uniform !== 'guard') || o.outer) return null;
  // women keep our pieces: the women's top kit is a collarless tee (no collar, no tie: the uniform read went), and it
  // clung to the bust; a collared blouse kit is still to find
  // (the kits we have are wrong for a uniform: the men's shirtsleeves kit is a short-sleeved henley, no collar or tie, so
  // the uniform read went; tried on the guard and desk sergeant, 2026-12-10). None until a collared shirt-and-tie kit passes
  // the licence gate; ?uniformkit=<id> tries one
  // the patrol kit (mh_uniform_patrol: Elvaerwyn's shirt with tie, CC-BY, + Toigo's suit trousers, CC0): collar, breast
  // pockets, tie, tucked; tinted per slot (shirt, trousers, tie). Women keep our pieces until a collared blouse kit exists
  const want = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('uniformkit') : null;
  // women take the same patrol kit (MakeHuman clothes follow the body's shape targets), with the front drape so the shirt
  // bridges from the bust down instead of clinging (the reason women kept our boxy pieces; board 123). ?nouniformkitw
  if (sex < 0.5) return typeof location !== 'undefined' && location.search.includes('nouniformkitw') ? null : { id: want ?? 'mh_uniform_patrol', keep: [], style: { flare: 0.003, drape: 1 } };
  return { id: want ?? 'mh_uniform_patrol', keep: [], style: { flare: 0.003 } };
}

/** Kits draped as cloth (tools/characters/drape): one hanging fits every build (the kit is bound to the body it is worn on). Null: none for this outfit yet. ?olddrape */
export function hungKit(o: Outfit, sex: number): KitChoice | null {
  if (typeof location !== 'undefined' && location.search.includes('olddrape')) return null;
  // ?hungkit=<id>: that kit on every man (to see one hanging on many builds)
  const want = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hungkit') : null; if (want && sex >= 0.5) return { id: want, keep: [], style: { flare: o.bottom.flare } };
  const style = { flare: o.bottom.flare }, kit = (id: string): KitChoice => ({ id, keep: [], style });
  if (sex >= 0.5 && !o.uniform && !o.outer && (o.bottom.kind === 'trousers' || o.bottom.kind === 'jeans')) {
    const s = o.top.sleeve, k = o.top.kind;
    if (k === 'knitPolo' && s < 1.2) return kit('mh_h_polo');
    if ((k === 'tee' || k === 'tank') && s < 1.2) return kit('mh_h_tee');
    if (k === 'dressShirt' || k === 'printShirt' || k === 'workShirt') {
      if (o.tie?.bow && s < 1.2) return kit('mh_h_bowtie');
      if (s < 1.2) return o.tie ? kit('mh_h_shirt_tie') : o.braces ? kit('mh_h_bowtie') : o.top.tucked === false ? kit('mh_h_shirt_out') : kit('mh_teddy_khaki');
      if (s < 1.7 || k === 'workShirt' || o.braces) return o.tie ? kit('mh_h_longshirt_tie') : kit('mh_h_rolled');
      return kit(o.tie ? 'mh_h_longshirt_tie' : 'mh_h_longshirt');
    }
  }
  if (sex >= 0.5 && !o.uniform && o.outer) { // coats: the hem swings on the skirt bones; blouson and cardigan end at the hips
    const k = o.outer.kind, id = k === 'suitJacket' || k === 'sportCoat' || k === 'leisureJacket' ? (o.tie ? 'mh_nick_navy' : 'mh_h_sportcoat') : k === 'windbreaker' || k === 'workJacket' || k === 'leather' ? 'mh_h_blouson' : k === 'cardigan' ? 'mh_h_cardigan' : k === 'smock' ? 'mh_h_smock' : k === 'trench' || k === 'raincoat' || k === 'overcoat' ? 'mh_h_overcoat' : null;
    if (id) return { id, keep: [], style: id === 'mh_h_blouson' || id === 'mh_h_cardigan' ? {} : { skirt: /smock|overcoat/.test(id) ? 0 : 1 } }; // (a long coat goes with the thighs: on the skirt bones it hung straight down through a seated man's legs)
  }
  if (sex < 0.5 && !o.uniform) return hungWomen(o);
  return null;
}
/** knits and tops cut close stay on their own kits; blouses, day dresses and plain dresses are draped (tools/characters/drape/women.py) */
function hungWomen(o: Outfit): KitChoice | null {
  const kit = (id: string, skirt = 1): KitChoice => ({ id, keep: [], style: skirt ? { skirt } : { flare: o.bottom.flare, legEase: 0.009 } }); // (slacks open to the hem as the outfit says, and a finger more: they clear the instep)
  // ?hungw=<kit>: every woman in it (fit on many builds)
  const want = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hungw') : null; if (want) return kit(want, /(blouse|wsuit)_slacks/.test(want) ? 0 : 1);
  const outer = o.outer?.kind, legs = o.bottom.kind === 'trousers' || o.bottom.kind === 'jeans', skirted = o.dress || o.bottom.kind === 'skirt';
  if (outer === 'trench' || outer === 'raincoat' || outer === 'overcoat') return kit(legs && !o.dress ? 'mh_h_wcoat_slacks' : 'mh_h_wcoat');
  if (outer === 'smock') return kit(legs && !o.dress ? 'mh_h_wsmock_slacks' : 'mh_h_wsmock');
  if (outer === 'cardigan' && skirted) return kit(o.dress ? 'mh_h_cardigan_dress' : 'mh_h_cardigan_skirt');
  if (outer === 'suitJacket' || outer === 'sportCoat' || outer === 'leisureJacket') { if (skirted) return kit('mh_h_wsuit'); if (legs) return kit('mh_h_wsuit_slacks', 0); } // (over slacks it goes with the thighs, like the men's long coats)
  if (outer) return null;
  if (o.dress) return o.top.kind === 'dressShirt' || o.top.collar === 'spread' ? kit('mh_h_shirtwaist') : kit('mh_h_shift');
  if (!['blouse', 'dressShirt', 'printShirt', 'workShirt', 'shell', 'knitPolo', 'tee'].includes(o.top.kind)) return null; // (polos and tees too: their old separates had a mottled skirt to the ankle, where in 1973 none of 12 counted reached the calf: crowd)
  if (o.bottom.kind === 'skirt') return kit('mh_h_blouse_skirt');
  return o.bottom.kind === 'trousers' || o.bottom.kind === 'jeans' ? kit('mh_h_blouse_slacks', 0) : null;
}

export function kitFor(o: Outfit, sex: number, seed: number): KitChoice | null {
  if (o.uniform) return uniformKit(o, sex); // the rest keep their own construction (badges, belts) until their kits exist
  const hung = hungKit(o, sex); if (hung) return hung; // (street people wear the draped clothes too)
  const male = sex >= 0.5, outer = o.outer?.kind ?? null, OLD = typeof location !== 'undefined' && location.search.includes('oldcut'), flare = { flare: OLD ? 0.03 : o.bottom.flare }; // (the trousers' own cut)
  if (male) {
    if (outer === 'suitJacket') return { id: seed % 3 === 0 ? 'mh_teddy_suit' : 'mh_nick_suit', keep: [], style: { ...flare, lapel: 1.6, vDepth: 0.03, collarPoint: 0.018 } };
    if (outer === 'sportCoat' || outer === 'leisureJacket') return { id: 'mh_teddy_sportcoat', keep: [], style: flare };
    if (!outer && o.bottom.kind === 'trousers' && ['dressShirt', 'knitPolo', 'tee', 'printShirt', 'workShirt'].includes(o.top.kind)) return { id: 'mh_teddy_shirtsleeves', keep: [], style: flare };
    return null;
  }
  if (outer === 'trench' || outer === 'raincoat' || outer === 'overcoat') return o.bottom.kind === 'trousers' || o.bottom.kind === 'jeans' ? { id: 'mh_delphine_coat', keep: [2], style: { ...flare, legEase: 0.035, skirt: 1 } } : null;
  if (outer === 'suitJacket' && o.bottom.kind === 'trousers') return { id: 'mh_delphine_suit', keep: [], style: { flare: OLD ? 0.04 : o.bottom.flare, lapel: 1.6, vDepth: 0.03 } };
  if (!outer && o.dress) return { id: 'mh_delphine_dress', keep: [], style: { skirt: 1, drape: 1 } };
  // a jacket over a skirt (CC0 Toigo women's suit); a cardigan over a skirt or a dress takes the same cut in a knit
  // (the procedural cardigan read as an inflated shell over a stiff flared skirt: oversight, cast close-ups)
  if (outer === 'suitJacket' || outer === 'sportCoat' || outer === 'leisureJacket') { if (o.bottom.kind === 'skirt' || o.dress) return { id: 'mh_women_jacket_skirt', keep: [], style: { skirt: 1 } }; }
  if (outer === 'cardigan' && (o.bottom.kind === 'skirt' || o.dress)) return { id: 'mh_women_knit_jacket_skirt', keep: [], style: { skirt: 1 } };
  // everyday separates (CC0 toigo pieces): a top over slacks or jeans, a top with a full skirt, a knit over slacks
  if (!outer || outer === 'cardigan' || outer === 'vest') {
    const knit = o.top.kind === 'sweater' || o.top.kind === 'turtleneck';
    const tops = ['blouse', 'tee', 'shell', 'knitPolo', 'printShirt', 'dressShirt', 'workShirt'];
    if ((o.bottom.kind === 'trousers' || o.bottom.kind === 'jeans') && !outer) return knit ? { id: 'mh_women_knit_slacks', keep: [], style: { flare: OLD ? 0.04 : o.bottom.flare, drape: 0.7 } } : tops.includes(o.top.kind) ? { id: 'mh_women_top_slacks', keep: [], style: { flare: OLD ? 0.04 : o.bottom.flare, drape: 0.7 } } : null;
    if (o.bottom.kind === 'skirt' && !outer && tops.includes(o.top.kind)) return { id: 'mh_women_top_skirt', keep: [], style: { skirt: 1, drape: 0.7 } };
  }
  return null;
}

/** Linear colour per tint slot from the outfit's fabrics (1 top, 2 bottom, 3 outer, 5 tie); null keeps the kit's own texture colour. */
export function outfitSlotColour(o: Outfit) {
  // ?slotcol: each layer its own colour (1 red, 2 green, 3 white, 4 blue), to see what comes through what
  if (typeof location !== 'undefined' && location.search.includes('slotcol')) return (slot: number) => ([[1, 0, 1], [1, 0, 0], [0, 1, 0], [0.8, 0.8, 0.8], [0, 0, 1], [1, 1, 0], [0, 1, 1]] as [number, number, number][])[slot] ?? null;
  return (slot: number): [number, number, number] | null => {
    const f = slot === 1 ? o.top.fabric : slot === 2 ? o.bottom.fabric : slot === 3 ? (o.outer?.fabric ?? o.top.fabric) : slot === 5 ? o.tie : null;
    if (slot === 6) return o.braces ? lin(o.braces) : null;
    return f ? lin(f.color) : null;
  };
}

const PATTERN_KIT: Record<string, number> = { houndstooth: 2, plaid: 3, check: 4, pinstripe: 5, floral: 6, paisley: 6, geometric: 7, stripeV: 8, stripeH: 9, denim: 10, tweed: 11, rib: 12 };
/** the repeat the id stands for (m), rbGarment's PATTERN_REPEAT: the wearer's own, 0.6 to 1.6 of it, travels as the id's fraction */
const REPEAT = [0, 0.011, 0.011, 0.085, 0.022, 0.014, 0.045, 0.06, 0.012, 0.03, 0.01, 0.006, 0.005];
/** Woven or printed pattern per tint slot (kits/rbGarment.ts material): id and the second colour, or null for solid. */
export function outfitSlotPattern(o: Outfit) {
  return (slot: number): { id: number; c2: [number, number, number] } | null => {
    const f = slot === 1 ? (o.dress ? o.bottom.fabric : o.top.fabric) : slot === 2 ? o.bottom.fabric : slot === 3 ? o.outer?.fabric ?? null : null;
    const id = f ? PATTERN_KIT[f.pattern] : undefined;
    return f && id ? { id: id + 0.4 * Math.min(1, Math.max(0, f.scale / REPEAT[id] - 0.6)), c2: lin(f.color2 ?? f.color) } : null;
  };
}
