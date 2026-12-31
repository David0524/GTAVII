/**
 * Who someone is to look at: body, face, skin, hair and facial hair, from a seed.
 * Variety comes from continuous parameters (skin tone, build, age, face shape, hair), never from
 * caricature: facial modifiers stay within moderate ranges for everyone. The population mix is a
 * rough midtown-Manhattan-1974 street mix (docs/WARDROBE_1974.md §5.1); it biases probabilities,
 * and every background draws from the same full ranges of build, age, hair and dress.
 */
import { Rng } from '../util/rng';
import type { BodyDesc } from './BodyModel';
import { MIN_ADULT_AGE, DEFAULT_MACRO } from './macro';

export type HairStyle =
  | 'bald' | 'buzz' | 'short' | 'sidePart' | 'slick' | 'combOver' | 'pompadour' | 'shag' | 'earLength' | 'feathered' | 'curlyMid' | 'afro' | 'afroShort'
  | 'longStraight' | 'bob' | 'ponytail' | 'braid' | 'updo' | 'setCurls' | 'cornrows' | 'flip'
  | 'pageboy' | 'pixie' | 'centerPart' | 'pressedCurl';
export type FacialHair = 'none' | 'stubble' | 'moustache' | 'horseshoe' | 'sideburns' | 'moustacheSideburns' | 'beard' | 'goatee';

/** the cut a street person is drawn with instead of their own: Low's simple hair (lowCut below), a test page */
export const streetCut: { of: ((a: Appearance) => HairStyle | null) | null } = { of: null };

export interface SkinDesc {
  /** sRGB hex of the mid-tone (forearm) colour. Kept within measured skin albedo (fair skin peaks
   *  near 0.6-0.65 linear in red): brighter values clip to white under real sunlight. */
  tone: string;
  /** 0..1 melanin estimate (drives SSS colour and how freckles/redness read). */
  melanin: number;
  redness: number; freckles: number; ageSpots: number;
  /** Heat/sweat sheen multiplier. */
  sheen: number;
}
export interface HairDesc {
  style: HairStyle;
  color: string;
  /** 0 straight … 1 tightly coiled. */
  texture: number;
  grey: number;
  /** where the grey sits: all through (default) or at the temples ("greying at the temples": sides, sideburns) */
  greyAt?: 'temples';
  /** Hairline recession 0..1 (temples), crown thinning 0..1. */
  recession: number; thinning: number;
  /** Volume multiplier for the style. */
  volume: number;
  length: number;
  parting: -1 | 0 | 1;
}
export interface Appearance {
  seed: number;
  sex: number; age: number;
  body: BodyDesc;
  /** Target stature in metres (barefoot). */
  stature: number;
  skin: SkinDesc;
  hair: HairDesc;
  facialHair: FacialHair;
  facialHairColor: string;
  eyeColor: string;
  /** Posture: 0 upright … 1 stooped (age, heat, fatigue). */
  slump: number;
  /** how far the collarbones hang below the stock stance, radians: the bodies stand square-shouldered (tools/characters/proportions.ts, slope) */
  shoulders?: number;
  /** Gait character: stride scale, arm swing, bounce. */
  gait: { stride: number; swing: number; bounce: number; speed: number; /** a captured walk (anim/walks.ts), from the sheet's words */ walk?: string };
  /** what they never take off (build/jewellery.ts) */
  jewels?: ('signet_l' | 'band_r' | 'bracelet_l')[];
}

interface Background { w: number; tone: [string, string]; anc: [number, number, number]; texture: [number, number]; hairCols: [string, number][]; eyes: [string, number][] }
const DARK_HAIR: [string, number][] = [['#1a1412', 5], ['#2a1e16', 3], ['#3e2a1c', 1]];
const BROWN_EYES: [string, number][] = [['#3a2414', 5], ['#5a3a1e', 2], ['#20140c', 2]];
const BACKGROUNDS: Background[] = [
  // European-descended New Yorkers (Irish, Italian, Jewish, Greek, Polish …)
  { w: 50, tone: ['#d6b09a', '#b8896a'], anc: [0.03, 0.02, 0.95], texture: [0, 0.45], hairCols: [['#2a1e16', 3], ['#4a3222', 3], ['#6a4a30', 2], ['#8a6a44', 1], ['#b89060', 0.6], ['#7a3a1e', 0.5], ['#1a1412', 2]], eyes: [['#3a2414', 3], ['#5a6a7a', 2], ['#4a6a4a', 1], ['#6a5a3a', 1]] },
  // Black New Yorkers (African American, Caribbean). What skin reflects, L* 51 to 30 (face/skinTone.ts: measured arms and the colour chart's patches, as the cast has it). From #8a5a3c down to
  // #3a2216 (L* 43 to 16) the darkest gave back half the light real skin does and read as black in a room (oversight, 30 Dec)
  { w: 24, tone: ['#99715a', '#5d4033'], anc: [0.85, 0.02, 0.13], texture: [0.75, 1], hairCols: DARK_HAIR, eyes: BROWN_EYES },
  // Puerto Rican, Dominican and other Latin American New Yorkers (a wide, mixed range)
  { w: 18, tone: ['#c9a07e', '#6a4428'], anc: [0.3, 0.05, 0.65], texture: [0.2, 0.95], hairCols: [['#1a1412', 4], ['#2a1e16', 3], ['#4a3222', 1.5]], eyes: BROWN_EYES },
  // Chinese and other East Asian New Yorkers
  { w: 5, tone: ['#d2ae8e', '#b08560'], anc: [0.02, 0.9, 0.08], texture: [0, 0.15], hairCols: [['#141010', 5], ['#221814', 2]], eyes: [['#2a1a10', 5], ['#3a2414', 2]] },
  // South Asian, Middle Eastern and others
  { w: 3, tone: ['#c8a07c', '#6e4a30'], anc: [0.15, 0.2, 0.65], texture: [0.1, 0.6], hairCols: DARK_HAIR, eyes: BROWN_EYES },
];

const mix = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t));
  return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
};
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };

/** Everyone must read as an adult at a glance (oversight, the crowd's grey bob: a round face, large eyes, a small chin). The features that
 *  say child in a face are held to adult ranges on anyone under 36: round head and full cheeks, big or low-set eyes, tall
 *  forehead, short nose, small chin and jaw. The draws are untouched, so nobody else changes. */
export function matureFace(l: Record<string, number>) {
  const hi = (k: string, v: number) => { if ((l[k] ?? 0) > v) l[k] = v; }, lo = (k: string, v: number) => { if ((l[k] ?? 0) < v) l[k] = v; };
  hi('head/head-round', 0.12); hi('cheek/lr-cheek-volume-incr', -0.12); lo('cheek/lr-cheek-bones-incr', 0.18);
  hi('eyes/lr-eye-scale-incr', -0.1); lo('eyes/lr-eye-trans-up', 0); hi('forehead/forehead-scale-vert-incr', -0.05);
  lo('nose/nose-scale-vert-incr', 0.1); hi('nose/nose-point-up', 0.05); lo('nose/nose-scale-depth-incr', 0);
  lo('chin/chin-prominent-incr', 0.12); lo('chin/chin-height-incr', 0.12); lo('chin/chin-jaw-drop-incr', 0.08);
  hi('head/head-scale-horiz-incr', -0.2); lo('head/head-scale-vert-incr', 0.15); hi('chin/chin-width-incr', -0.1); lo('head/head-oval', 0.25);
  // (the first woman of the adults gallery: a full, wide face over a tiny pointed chin, tall round eyes)
  hi('head/head-fat-incr', 0); lo('chin/chin-width-incr', -0.35); hi('eyes/lr-eye-height2-incr', 0.1); hi('cheek/lr-cheek-volume-incr', -0.2); hi('head/head-scale-horiz-incr', -0.25);
}

/** youngest shape anyone is built on: the 25-year-old target alone reads as a teenager on a wide or short face (age itself is unchanged) */
const FACE_AGE = 33, MATURE_TO = 36;
export interface AppearanceOpts { sex?: number; age?: number; minAge?: number; maxAge?: number; overrides?: Partial<Appearance> }

/**
 * An adult's head is a seventh to an eighth of the height. One in eight street people of any age came out under 6.7 heads tall, down
 * to 5.7, a child's proportion (tools/characters/adult-shape.ts): a short body shape scaled up to its stature takes its large
 * head along, and a tall head and forehead add to it. Those ends of the ranges are held in; so are the low eyes and small
 * chin that went with them. Street people only; the draws are untouched.
 */
function adultHead(macro: { height: number }, l: Record<string, number>) {
  const hi = (k: string, v: number) => { if ((l[k] ?? 0) > v) l[k] = v; }, lo = (k: string, v: number) => { if ((l[k] ?? 0) < v) l[k] = v; };
  macro.height = 0.45 + Math.max(0, macro.height - 0.1) * 0.5625; // 0.1..0.9 onto 0.45..0.9: the order of the draws kept
  hi('head/head-scale-vert-incr', 0.08); lo('head/head-scale-vert-incr', -0.2); hi('forehead/forehead-scale-vert-incr', 0.1);
  lo('chin/chin-height-incr', -0.12); hi('head/head-scale-horiz-incr', 0.15); hi('head/head-round', 0.3);
}
const OLD_HEAVY = typeof location !== 'undefined' && location.search.includes('oldheavy');
/**
 * Where a heavier body carries it. MakeHuman's weight target swells everything alike: ballooning thighs, puffed upper arms and
 * wide padded shoulders under an ordinary waist (oversight on the first street view). Above a weight of 0.5 it moves to where
 * people do carry it: men to the belly and the depth of the trunk, women to the belly and hips, less of it on the arms and legs.
 */
function carryWeight(locals: Record<string, number>, weight: number, male: boolean) {
  const h = Math.min(1, Math.max(0, (weight - 0.5) / 0.35)); if (!h) return;
  const add = (k: string, v: number) => { locals[k] = Math.max(-1, Math.min(1, (locals[k] ?? 0) + v * h)); };
  add('armslegs/lr-upperarm-fat-incr', male ? -0.7 : -0.5); add('measure/measure-upperarm-circ-incr', -0.3); add('armslegs/lr-upperarm-shoulder-muscle-incr', -0.5);
  add('armslegs/lr-upperleg-fat-incr', male ? -0.8 : -0.45); add('measure/measure-thigh-circ-incr', male ? -0.5 : -0.3);
  add('measure/measure-shoulder-dist-incr', -0.25);
  add('stomach/stomach-tone-incr', male ? -0.7 : -0.4); add('measure/measure-waist-circ-incr', male ? 0.3 : 0.15); add('torso/torso-scale-depth-incr', male ? 0.25 : 0.1);
  if (male) { add('measure/measure-hips-circ-incr', -0.35); add('buttocks/buttocks-volume-incr', -0.3); }
}
const OLD_SIZES = typeof location !== 'undefined' && location.search.includes('oldsizes');
/** what brings the average person to the survey's (a little on its slim side: it measured soldiers): [target, men, women] */
const TO_SURVEY: [string, number, number][] = [
  ['measure/measure-neck-circ-incr', 0.4, 0.5], ['neck/neck-scale-horiz-incr', 0.5, 0.45], ['neck/neck-scale-depth-incr', 0.5, 0.45], ['measure/measure-shoulder-dist-incr', 0.6, 0.7],
  ['armslegs/lr-upperarm-shoulder-muscle-incr', 0.45, 0.5], ['torso/torso-scale-depth-incr', 0.3, 0.25], ['armslegs/lr-foot-scale-incr', 0.1, 0.42], ['armslegs/lr-hand-scale-incr', 0, 0.3],
];
/** the generated head against the body (the cast's and the pool's heads are sized where they are fitted) */
const HEAD_TO_SURVEY: [number, number] = [1.04, 1.08];
/** seeds that still read young after the limits: never built, wherever a seed comes from (oversight, the adults gallery) */
/** nobody is built shorter (oversight on board 177: a small figure in a big coat can read as young from afar) */
export const MIN_STATURE = 1.52;
const SEED_OUT = new Set([1736347352]);
export function generateAppearance(seed: number, opts: AppearanceOpts = {}): Appearance {
  if (SEED_OUT.has(seed >>> 0)) seed = (seed ^ 0x9e3779b9) >>> 0;
  const rng = new Rng(seed);
  const r = { body: rng.fork(1), face: rng.fork(2), skin: rng.fork(3), hair: rng.fork(4) };
  const sex = opts.sex ?? (rng.chance(0.6) ? 1 : 0); // weekday avenue mix (doc §5.1)
  // ages on a 1974 Manhattan street: mostly 20s to 50s (oversight, sim's 20:50 kerb shot: 5 of 7 white-haired). The old mix
  // (18-35 40%, 36-59 40%, 60-86 20%, uniform) put 35% of people at 50+ and 7 of the first 32 crowd templates at 78-83.
  // Now 25-32 30% (18-29 before nobody was under 25), 30-44 35%, 45-59 25%, 60-78 10%. ?oldages: the old mix
  const OLD_AGES = typeof location !== 'undefined' && location.search.includes('oldages');
  const AGE_MIX: [[number, number], number][] = OLD_AGES ? [[[18, 35], 40], [[36, 59], 40], [[60, 86], 20]] : [[[MIN_ADULT_AGE, 32], 30], [[30, 44], 35], [[45, 59], 25], [[60, 78], 10]];
  const age = opts.age ?? Math.round(rng.weighted<[number, number]>(AGE_MIX).reduce((a, b) => a + rng.next() * (b - a)));
  // adults only: callers can narrow the range but never go below MIN_ADULT_AGE
  const fin = (v: number | undefined, d: number) => (v !== undefined && Number.isFinite(v) ? v : d); // NaN / missing bounds never leak through
  const clampAge = Math.max(MIN_ADULT_AGE, Math.min(fin(opts.maxAge, 90), Math.max(fin(opts.minAge, MIN_ADULT_AGE), fin(age, MIN_ADULT_AGE))));
  const bg = rng.weighted(BACKGROUNDS.map((b) => [b, b.w] as const));
  const male = sex >= 0.5;

  // --- body ---
  const ageW = clampAge > 40 ? (clampAge - 40) / 50 : 0;
  const weight = r.body.normal(0.42 + ageW * 0.18, 0.13, 0.05, 0.95);
  const muscle = Math.min(typeof location !== 'undefined' && location.search.includes('oldbuild') ? 1 : male ? 0.8 : 0.72, r.body.normal(male ? 0.52 : 0.42, 0.12, 0.1, 0.9) - ageW * 0.1);
  const anc = bg.anc.map((a) => Math.max(0.01, a + r.body.normal(0, 0.12))) as [number, number, number];
  const macro = { ...DEFAULT_MACRO, sex, age: clampAge, weight, muscle, height: r.body.normal(0.5, 0.15, 0.1, 0.9), proportions: r.body.normal(0.55, 0.12, 0.3, 0.85), african: anc[0], asian: anc[1], caucasian: anc[2] };
  const stature = Math.max(MIN_STATURE, (male ? r.body.normal(1.755, 0.07, 1.55, 1.98) : r.body.normal(1.625, 0.065, 1.5, 1.82)) - ageW * 0.03);
  const locals: Record<string, number> = {};
  const L = (k: string, sd: number, rr = r.face) => { locals[k] = rr.normal(0, sd, -1, 1); };
  // face (moderate ranges for everyone)
  for (const k of ['nose/nose-scale-horiz-incr', 'nose/nose-scale-vert-incr', 'nose/nose-scale-depth-incr', 'nose/nose-hump-incr', 'nose/nose-point-width-incr', 'nose/nose-nostrils-width-incr', 'nose/nose-volume-incr', 'nose/nose-trans-up', 'nose/nose-curve-convex', 'nose/nose-point-up']) L(k, 0.28);
  for (const k of ['mouth/mouth-scale-horiz-incr', 'mouth/mouth-scale-vert-incr', 'mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr', 'mouth/mouth-trans-up', 'mouth/mouth-angles-up']) L(k, 0.25);
  // a neutral rest: the base mesh's mouth sits with its corners turned down, and every face read as the same frown (oversight
  // on board 133). Corners lifted to level (a little less with age: they do droop), lips a touch fuller (rounded vermilion,
  // not flat planes). Offsets on the drawn values: the random sequence and so every other feature are unchanged. ?oldmouthrest
  if (!(typeof location !== 'undefined' && location.search.includes('oldmouthrest'))) {
    const cl = (v: number) => Math.max(-1, Math.min(1, v));
    locals['mouth/mouth-angles-up'] = cl(locals['mouth/mouth-angles-up'] + 0.45 - ageW * 0.2);
    locals['mouth/mouth-upperlip-volume-incr'] = cl(locals['mouth/mouth-upperlip-volume-incr'] + 0.2);
    locals['mouth/mouth-lowerlip-volume-incr'] = cl(locals['mouth/mouth-lowerlip-volume-incr'] + 0.15);
  }
  for (const k of ['chin/chin-prominent-incr', 'chin/chin-width-incr', 'chin/chin-height-incr', 'chin/chin-jaw-drop-incr', 'cheek/lr-cheek-bones-incr', 'cheek/lr-cheek-volume-incr', 'forehead/forehead-scale-vert-incr', 'eyebrows/eyebrows-trans-up', 'eyebrows/eyebrows-angle-up']) L(k, 0.28);
  for (const k of ['eyes/lr-eye-scale-incr', 'eyes/lr-eye-trans-up', 'eyes/lr-eye-height2-incr', 'eyes/lr-eye-bag-incr', 'ears/lr-ear-scale-incr', 'ears/lr-ear-flap-incr', 'ears/lr-ear-lobe-incr', 'head/head-scale-horiz-incr', 'head/head-scale-vert-incr', 'head/head-fat-incr']) L(k, 0.25);
  // (matureFace below holds these in for young adults)
  // one dominant head-shape tendency
  locals[`head/head-${r.face.pick(['oval', 'round', 'square', 'rectangular', 'triangular', 'diamond'])}`] = r.face.range(0.15, 0.55);
  if (clampAge < MATURE_TO) matureFace(locals);
  // small natural asymmetry
  for (const k of ['asym/asym-eye-1-l', 'asym/asym-nose-1-r', 'asym/asym-mouth-1-l', 'asym/asym-jaw-1-r', 'asym/asym-brown-1-l']) locals[k] = r.face.range(0, 0.35);
  // build details
  for (const k of ['measure/measure-waist-circ-incr', 'measure/measure-hips-circ-incr', 'measure/measure-shoulder-dist-incr', 'measure/measure-neck-circ-incr', 'measure/measure-upperarm-circ-incr', 'measure/measure-thigh-circ-incr', 'measure/measure-calf-circ-incr', 'torso/torso-vshape-incr']) L(k, 0.25, r.body);
  // shoulders: narrower on average and a tighter spread (oversight on board 125: at 20 m torsos read as padded blocks and
  // two of six were much wider; bi-deltoid width ran to 0.28 of stature). The same draws, re-centred and scaled (?oldbuild)
  if (!(typeof location !== 'undefined' && location.search.includes('oldbuild'))) {
    locals['measure/measure-shoulder-dist-incr'] = Math.max(-1, Math.min(1, locals['measure/measure-shoulder-dist-incr'] * 0.72 - (male ? 0.08 : 0.18)));
    locals['torso/torso-vshape-incr'] = Math.max(-1, Math.min(1, locals['torso/torso-vshape-incr'] * 0.72 - (male ? 0 : 0.1)));
  }
  if (!male) { locals['measure/measure-bust-circ-incr'] = r.body.normal(0, 0.25, -0.8, 0.8); }
  // men: flatten the pectoral shelf and nipple points (the base male mesh at average-plus weight
  // shades as a bust under shirts); heavier men keep a little more chest
  // (paired modifiers take their positive name; a negative value applies the opposite target)
  else {
    // the soft, low chest of MakeHuman's average-plus-weight male reads as a bust: take the bust
    // girth in (heavier men keep some), lift what remains, flatten the points
    locals['measure/measure-bust-circ-incr'] = -Math.min(0.85, 0.55 + weight * 0.35);
    locals['breast/breast-volume-vert-up'] = 0.6; locals['breast/breast-trans-up'] = 0.4;
    locals['torso/torso-muscle-pectoral-incr'] = -Math.max(0, 0.4 - muscle * 0.3);
  }
  if (opts.sex === undefined) adultHead(macro, locals);
  // MakeHuman's people against a body survey (ANSUR II, 6,068 adults; tools/characters/proportions.ts): on average the neck was 1.8 (men) and 2.6 (women)
  // standard deviations too thin, the shoulders 1.6 and 2.1 too narrow, women's feet 3 too short, heads 4 and 7 % too small. ?oldsizes
  if (!OLD_SIZES) for (const [k, m, w] of TO_SURVEY) locals[k] = Math.max(-1, Math.min(1, (locals[k] ?? 0) + (male ? m : w)));
  // street people only (the cast's bodies are approved as they are: they pass a sex)
  if (opts.sex === undefined && !OLD_HEAVY) carryWeight(locals, weight, male);
  if (clampAge > 55) { locals['head/head-age-incr'] = (clampAge - 55) / 35 * 0.8; locals['neck/neck-double-incr'] = weight > 0.55 ? r.body.range(0, 0.5) : 0; }

  // --- skin ---
  const t = r.skin.next();
  const tone = mix(bg.tone[0], bg.tone[1], t);
  const melanin = 1 - lum(tone);
  const skin: SkinDesc = {
    tone, melanin,
    redness: r.skin.range(0.1, 0.6) * (1 - melanin * 0.6),
    freckles: bg === BACKGROUNDS[0] && r.skin.chance(0.2) ? r.skin.range(0.2, 0.8) : 0,
    ageSpots: Math.max(0, (clampAge - 50) / 40) * r.skin.range(0.2, 1),
    sheen: r.skin.range(0.6, 1.2),
  };

  // --- hair ---
  const texture = r.hair.range(bg.texture[0], bg.texture[1]);
  // greying: from the mid-30s, about half grey near 60 and white past 70 (was linear from 35, half grey at 55 and white at
  // 75 with a wide spread: white heads in their 50s), a few years later for African and East Asian ancestry
  const greyN = r.hair.normal(0, OLD_AGES ? 0.15 : 0.1), greyA = clampAge - (OLD_AGES ? 0 : 5 * ((macro as unknown as { african: number; asian: number }).african + (macro as unknown as { asian: number }).asian));
  const grey = Math.min(1, Math.max(0, OLD_AGES ? (clampAge - 35) / 40 + greyN : Math.max(0, (greyA - 35) / 38) ** 1.4 + greyN * Math.min(1, Math.max(0, (clampAge - 32) / 8)))); // (the spread too: it greyed people of 25)
  const coily = texture > 0.7;
  let style: HairStyle;
  if (male) {
    style = clampAge < 35
      ? r.hair.weighted<HairStyle>([['shag', coily ? 0.5 : 45], ['earLength', coily ? 0 : 20], ['short', 20], ['afro', coily ? 40 : 1], ['afroShort', coily ? 25 : 0], ['curlyMid', texture > 0.4 ? 10 : 2], ['feathered', coily ? 0 : 8], ['cornrows', coily ? 3 : 0]])
      : clampAge < 60
        ? r.hair.weighted<HairStyle>([['sidePart', coily ? 3 : 30], ['short', 25], ['slick', coily ? 0 : 10], ['pompadour', coily ? 0 : 4], ['afroShort', coily ? 30 : 0], ['earLength', coily ? 0 : 8], ['combOver', 6], ['buzz', 5]])
        : r.hair.weighted<HairStyle>([['sidePart', coily ? 2 : 25], ['short', 25], ['combOver', 15], ['slick', 8], ['bald', 10], ['buzz', 8], ['afroShort', coily ? 20 : 0]]);
  } else {
    style = clampAge < 35
      ? r.hair.weighted<HairStyle>([['longStraight', coily ? 3 : 40], ['shag', 20], ['bob', 15], ['afro', coily ? 35 : 1], ['ponytail', 6], ['braid', coily ? 8 : 4], ['updo', 5], ['feathered', coily ? 0 : 8], ['flip', 4], ['cornrows', coily ? 4 : 0], ['centerPart', coily ? 0 : 18], ['pageboy', coily ? 0 : 6], ['pixie', 4], ['pressedCurl', coily ? 8 : 0]])
      : clampAge < 50
        ? r.hair.weighted<HairStyle>([['bob', 25], ['shag', 15], ['flip', 15], ['setCurls', 15], ['longStraight', coily ? 1 : 10], ['afroShort', coily ? 25 : 0], ['updo', 10], ['pageboy', coily ? 0 : 10], ['pixie', 6], ['pressedCurl', coily ? 20 : 0]])
        : r.hair.weighted<HairStyle>([['setCurls', 70], ['bob', 12], ['updo', 10], ['afroShort', coily ? 15 : 0], ['pressedCurl', coily ? 35 : 0], ['pixie', 4]]);
  }
  // no ponytails or braids on the street's women: on a small build in a dress they read as a girl (the street crowd's seed
  // 866882170). The draw stays, so everyone else keeps theirs
  if (!male && opts.sex === undefined && (style === 'ponytail' || style === 'braid')) style = coily ? 'afroShort' : 'longStraight';
  const baseHair = r.hair.weighted(bg.hairCols);
  const recession = male ? Math.max(0, (clampAge - 25) / 50 * r.hair.range(0, 1.4)) : 0;
  const hair: HairDesc = {
    // (?forcehair=<style>: every generated person in that style, for look checks; the rng draws are unchanged)
    style: (typeof location !== 'undefined' && (new URLSearchParams(location.search).get('forcehair') as HairStyle | null)) || (male && recession > 0.85 && style !== 'combOver' && r.hair.chance(0.5) ? 'bald' : style),
    color: mix(baseHair, clampAge > 60 ? '#d8d4cc' : '#8a8680', grey * 0.85), texture, grey,
    recession: Math.min(1, recession), thinning: male ? Math.min(1, Math.max(0, (clampAge - 35) / 45 * r.hair.range(0, 1.3))) : 0,
    volume: r.hair.range(0.8, 1.2), length: r.hair.range(0.8, 1.2), parting: r.hair.pick([-1, 0, 1] as const),
  };
  // facial hair (men 20–50: moustache 30%, sideburns 30%, beard 5%; doc §5.6)
  let facialHair: FacialHair = 'none';
  if (male) {
    const p = clampAge <= 50 ? 1 : 0.5;
    facialHair = r.hair.weighted<FacialHair>([['none', 40], ['moustache', 18 * p], ['moustacheSideburns', 12 * p], ['sideburns', 18 * p], ['horseshoe', 4 * p], ['beard', 5 * p], ['goatee', 2 * p], ['stubble', 10]]);
  }
  const out: Appearance = {
    seed, sex, age: clampAge, body: { macro, locals, ...(opts.sex === undefined && !OLD_SIZES ? { headOwn: HEAD_TO_SURVEY[male ? 0 : 1] } : {}) }, stature, skin, hair, facialHair,
    facialHairColor: mix(hair.color, '#2a1e16', 0.15), eyeColor: r.face.weighted(bg.eyes),
    slump: Math.min(1, Math.max(0, (clampAge - 50) / 40 + r.body.normal(0, 0.12))),
    gait: { stride: r.body.normal(1, 0.06, 0.85, 1.15) * (clampAge > 65 ? 0.85 : 1), swing: r.body.normal(1, 0.2, 0.5, 1.5), bounce: r.body.normal(1, 0.2, 0.6, 1.4), speed: r.body.normal(1, 0.08, 0.75, 1.2) * (clampAge > 65 ? 0.8 : 1) },
    ...opts.overrides,
  };
  // street people: a soft bob without grey, or long loose hair on somebody small or clean-shaven, makes a grown person read as a teenager
  // (adult.ts, whose rules these are). They get a grown-up's cut and stay who they are: refusing them left the street grey-haired
  if (opts.sex === undefined && !opts.overrides?.hair) {
    const h = out.hair, long = /^(bob|pageboy|pixie|longStraight|centerPart|ponytail|braid|shag|earLength|curlyMid|feathered|flip)$/.test(h.style), k = (seed >>> 5) % 8, w = (macro as { weight?: number }).weight ?? 0.5;
    if (!male && ((/^(bob|pageboy|pixie|shag)$/.test(h.style) && clampAge < 62 && h.grey < 0.4) || (long && clampAge < 45 && (stature < 1.66 || w < 0.38)))) out.hair = { ...h, style: coily ? (k < 4 ? 'afroShort' : 'pressedCurl') : k < 4 ? 'updo' : 'setCurls' };
    else if (male && long && clampAge < 45 && !/moustache|beard|goatee|horseshoe/i.test(facialHair)) out.hair = { ...h, style: coily ? 'afroShort' : k < 3 ? 'sidePart' : k < 7 ? 'short' : 'slick' };
  }
  if (opts.sex === undefined && !opts.overrides?.hair && streetCut.of) { const style = streetCut.of(out); if (style) out.hair = { ...out.hair, style }; }
  // overrides can't make anyone younger than an adult either (age and the body's macro age)
  out.age = Math.max(MIN_ADULT_AGE, out.age); out.stature = Math.max(MIN_STATURE, out.stature);
  out.body = { ...out.body, macro: { ...out.body.macro, age: Math.max(FACE_AGE, out.body.macro.age) } };
  return out;
}

/**
 * Police and guards: the heaviest tenth of the weight draw trimmed (1974 patrol officers passed a fitness standard;
 * oversight on board 129: keep the heavy tail, trim its top 10%). Caps the macro weight at the draw's 90th percentile
 * for that age (mean + 1.28 sd). Their hair is off the collar. Same object back when nothing changes. ?oldbuild keeps the full range.
 */
export function dutyFit(app: Appearance, uniform: string | null | undefined): Appearance {
  if ((uniform !== 'police' && uniform !== 'guard') || (typeof location !== 'undefined' && location.search.includes('oldbuild'))) return app;
  // hair on duty: off the collar. Pinned up or cropped, never hanging loose (an officer's waist-long loose hair: look critic, crop 06b)
  const loose = /^(longStraight|centerPart|shag|feathered|flip|pageboy|ponytail|braid|bob|earLength)$/.test(app.hair.style), big = /^(afro|curlyMid)$/.test(app.hair.style);
  if (loose || big) app = { ...app, hair: { ...app.hair, style: big || (loose && app.hair.texture > 0.7) ? 'afroShort' : app.sex < 0.5 ? 'updo' : 'short' } };
  const ageW = app.age > 40 ? (app.age - 40) / 50 : 0, cap = 0.42 + ageW * 0.18 + 1.28 * 0.13;
  if (app.body.macro.weight <= cap) return app;
  return { ...app, body: { ...app.body, macro: { ...app.body.macro, weight: cap } } };
}
