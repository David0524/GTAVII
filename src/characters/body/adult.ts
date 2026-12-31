/**
 * Would anyone take this person for under 25? The written age (25 and up, always) does not settle it: a slight, short 28-year-old in a
 * T-shirt with a soft bob reads as a teenager (oversight, 24 Dec, a guest in the Arden's bar). So nobody in the street or a room is drawn whose
 * height, build and haircut leave it open. Rules on the numbers a body is made from; the built shape (heads tall, face) is measured by
 * tools/characters/adult-shape.ts, and tests/crowd-adults.test.ts holds the two together.
 */
import { generateAppearance, streetCut, type Appearance } from './appearance';

/** scanned heads the crowd does not use: they could pass for under 25 at a glance, whoever wears them (the faces chat looked at all 31 side by
 *  side, 24 Dec; a blonde ponytail and a cropped smooth face had been reported from the street and the Corwin's sofa) */
export const YOUNG_HEADS = ['Female_Adult_01', 'Female_Adult_03', 'Female_Adult_04', 'Female_Adult_05', 'Female_Adult_07', 'Female_Adult_08', 'Female_Adult_11', 'Female_Adult_12', 'Female_Adult_13', 'Female_Adult_14', 'Female_Adult_15', 'Female_Adult_17', 'Female_Party_01', 'Male_Adult_01', 'Male_Adult_02', 'Male_Adult_06', 'Male_Adult_08', 'Male_Adult_09', 'Male_Adult_10', 'Male_Adult_11', 'Male_Adult_16',
  // (faces, 25 Dec: thirty-odd by the scan, younger to look at)
  'ict_m_cau_34', 'ict_f_lat_35'];
/** Faces without a line in them, a small jaw, round eyes: adult by the scan's age (one is fifty-seven), but from the front and up close, on a bar stool, they do not
 *  look it (oversight, 30 Dec; all thirty heads looked at side by side). Nobody with one sits or stands in a room. The same for women with our own generated face */
export const SMOOTH_HEADS = new Set(['ict_f_asn_36', 'ict_f_cau_38', 'ict_f_afr_57', 'ict_f_lat_54', 'ict_m_afr_33']);
export const smoothFace = (p: { sex: number; age: number; headId?: string | null }) => (p.headId ? SMOOTH_HEADS.has(p.headId) : p.headId === null && p.sex < 0.5 && p.age < 62);
/** Seen from behind there is no face to go by: the height, the hair and the clothes say it (oversight, 30 Dec: a short person in a white T-shirt outside a movie house, another in a
 *  yellow top and red trousers by a signal, could be taken for children). Under SHORT nobody is on the street or in a room, but women of fifty-five up with gray hair, bare-headed, with a
 *  handbag, not in jeans. Round adult theaters, bars and the trade nobody at all under TALL, and nobody with a smooth face (crowd/casting.ts) */
export const SHORT = 1.62, TALL = 1.68;
/** From 20 m the eye takes the hair for the head: a round head of hair over thin arms and legs reads as a girl (oversight, 30 Dec: a woman in a short red dress in the rain, Fifth Avenue).
 *  The baked bodies are measured with their hair on (tools/crowd/bake/silhouette.ts); for somebody made up it goes by the haircut */
export const BIG_HAIR = /^(setCurls|afro|pressedCurl|curlyMid|flip|shag)$/;
export const slightUnderHair = (a: { sex: number; stature: number; body: { macro: unknown }; hair: { grey: number } }) => { const w = (a.body.macro as { weight?: number }).weight ?? 0.5; return a.sex < 0.5 && a.hair.grey < 0.5 && a.stature < 1.7 && (w < 0.51 || a.stature < 1.64); };
export const SEEN_MIN = 5.9;
export const grayFromBehind = (a: { sex: number; age: number; hair: { grey: number } }) => a.sex < 0.5 && a.age >= 55 && a.hair.grey >= 0.6; // (at 0.45 it looks brown from behind: the board of 30 Dec)
/** A short dress or skirt on a woman reads as a girl from behind or seated, whatever her age, height and bag (a woman of 54, 1.64 m, by the hotel on Herald Square;
 *  another of 50, 1.75 m, on the Corwin's sofa: 30 Dec). The street's outfits have none (wardrobe/outfit.ts calm) */
export const girlishFromBehind = (a: { sex: number; stature: number; hair: { grey: number } }, o: { bottom: { kind: string; length: number }; }) => a.sex < 0.5 && o.bottom.kind === 'skirt' && o.bottom.length < 0.09;
export const grownClothes = (w: { hat: boolean; skirt: boolean; carried: boolean; jeans: boolean }) => !w.hat && !w.jeans && w.carried;
/** cuts that read young on a small or slight person */
export const YOUNG_HAIR = /^(bob|pageboy|pixie|longStraight|centerPart|ponytail|braid|shag|earLength|curlyMid|feathered|flip)$/;
/** why not, or null: clearly an adult at a glance */
export function readsYoung(a: Pick<Appearance, 'sex' | 'age' | 'stature' | 'body' | 'hair' | 'facialHair'>): string | null {
  const man = a.sex >= 0.5, { weight = 0.5, muscle = 0.5 } = a.body.macro as { weight?: number; muscle?: number }, H = a.stature;
  // past forty-five the face and the hair say it; before, the height has to
  if (H < (man && a.age < 45 ? TALL : SHORT) && !(H >= 1.53 && grayFromBehind(a))) return 'small';
  // a soft bob with no grey in it, on the smooth face of a generated woman, reads as a girl at any age (the Arden's guest: 49, 1.66 m, average build)
  if (!man && a.age < 62 && /^(bob|pageboy|pixie|shag)$/.test(a.hair.style) && a.hair.grey < 0.4) return `soft cut (${a.hair.style}), no grey`;
  // from behind neither the face nor the age helps: a slight small woman without gray hair stays a girl at fifty (the board of 30 Dec)
  if (!man && H < 1.66 && weight < 0.38 && a.hair.grey < 0.5) return 'slight and small, no gray';
  if (a.age >= 45) return null;
  // a round body has a round face, and on it even thirty-six years look smooth and childlike when she is small as well (oversight, 25 Dec: a guest on Kaplan's stool, 1.63 m)
  if (!man && a.age < 42 && weight > 0.57 && H < 1.67) return 'small and round-faced';
  if (weight < 0.33 && H < (man ? 1.78 : 1.7)) return 'slight';
  if (weight < 0.24) return 'very thin';
  if (man && muscle < 0.33) return 'narrow shoulders';
  // (after looking at 276 people one by one, 24 Dec: the generated face has no lines before about 33 and reads as 20 to 22. To be loosened when the faces are
  // older-looking; a clean-shaven man with long soft hair as a boy)
  // (Low draws no beards: there a man of twenty-six has nothing but a smooth face)
  const beard = man && !streetCut.of && /moustache|beard|goatee|horseshoe/i.test(a.facialHair);
  if (a.age < (man ? 32 : 33) && !beard) return 'a smooth face of about thirty';
  if (a.age < 45 && YOUNG_HAIR.test(a.hair.style) && !beard && (man || H < 1.66 || weight < 0.38)) return `young haircut (${a.hair.style})`;
  return null;
}
/** Low draws a smooth face and one solid shell of hair: loose or soft hair on anyone under forty-five is put up or set there (appearance.ts streetCut) */
export const lowCut = (a: Appearance): Appearance['hair']['style'] | null => (a.age < 45 && YOUNG_HAIR.test(a.hair.style) ? (a.sex >= 0.5 ? 'sidePart' : (a.seed >>> 7) & 1 ? 'updo' : 'setCurls') : null);
/** for somebody made up on the spot: nobody has looked at their clothes, so nobody short at all */
export const refused = (a: Parameters<typeof readsYoung>[0]) => readsYoung(a) ?? (a.stature < SHORT ? 'small' : BIG_HAIR.test(a.hair.style) && slightUnderHair(a) ? 'much hair on a slight body' : null);
const kept = new Map<string, number>();
/** `seed`, or the person who takes their place: the same sex, and of thirty who pass the one nearest in height, build, skin and age. So a refused
 *  youth becomes somebody older of the same stature, not somebody taller, and the street keeps its short, its slight and its mix (counted in
 *  tests/crowd-adults.test.ts). The same answer everywhere for the same seed */
export function adultSeed(seed: number, /** at an adult place: TALL, and with our own face no woman under 62 */ tall?: 'scan' | 'own'): number {
  const no = (b: Appearance) => refused(b) ?? (tall && (b.stature < TALL || (tall === 'own' && smoothFace({ sex: b.sex, age: b.age, headId: null }))) ? 'at an adult place' : null);
  seed >>>= 0; const a = generateAppearance(seed); if (!no(a)) return seed;
  const id = `${seed}${tall ?? ''}`, had = kept.get(id); if (had !== undefined) return had;
  const w = (x: Appearance) => (x.body.macro as { weight?: number }).weight ?? 0.5;
  let s = seed, best = seed, bd = Infinity, n = 0;
  for (let k = 0; k < (tall ? 3000 : 400) && n < (tall ? 8 : 30); k++) { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; const b = generateAppearance(s); if ((b.sex >= 0.5) !== (a.sex >= 0.5) || no(b)) continue; n++;
    const d = Math.abs(b.stature - a.stature) * 22 + Math.abs(w(b) - w(a)) + Math.abs(b.skin.melanin - a.skin.melanin) * 2.5 + Math.abs(b.age - Math.max(33, a.age)) * 0.03; if (d < bd) { bd = d; best = s; } }
  if (kept.size > 2000) kept.clear(); kept.set(id, best); return best;
}
