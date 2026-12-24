/**
 * Who walks how. The captured walks (moves.bin, tools/characters/build-mocap.ts) are chosen per person by age, build, clothes and
 * temper, and stay theirs. No random numbers: the crowd's worker and the page must agree on the same person.
 */
import type { AnimLibrary } from './AnimLibrary';
import type { Personality } from './Animator';

const OLD_WALK = typeof location !== 'undefined' && location.search.includes('oldwalk');
/** a stable number in 0..1 for a person (k: another one of theirs) */
export function trait(p: Personality, k = 0) {
  let h = Math.imul((p.rest?.seed ?? Math.round((p.stride * 7919 + p.swing * 104729 + p.bounce * 1299709 + p.age * 31) * 1000)) + k * 0x9e3779b9, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** how likely each walk is for this person (0: never) */
const old = (p: Personality) => (p.age > 68 ? 1 : p.age > 58 ? (p.age - 58) / 10 : 0), big = (p: Personality) => Math.min(1, Math.max(0, ((p.girth ?? 0) - 0.03) / 0.08));
const WALKS: Record<string, (p: Personality) => number> = {
  walk_neutral: (p) => 3 * (1 - old(p)),
  walk_brisk: (p) => (p.formal ? 1.6 : 0.8) * (1 - old(p)) * (1 - big(p)),
  walk_proud: (p) => (p.formal ? 1.2 : 0.7) * (1 - 0.6 * old(p)),
  walk_reserved: () => 0.9,
  walk_pockets: (p) => (p.formal ? 0.3 : 0.8) * (1 - old(p)),
  walk_handsback: (p) => (p.age > 50 ? 0.8 : 0.05),
  walk_folded: (p) => 0.15 * (1 - old(p)),
  walk_heavy: (p) => 0.2 + 3 * big(p),
  walk_belly: (p) => 3 * big(p),
  walk_old: (p) => 6 * old(p),
  // (walk_cane_r needs a cane in the hand: it is asked for by name, never drawn)
  walk_limp_l: (p) => 0.08 + 0.5 * old(p),
  walk_limp_r: (p) => 0.08 + 0.5 * old(p),
  walk_tired: (p) => 0.5 + 1.5 * p.slump,
  walk_angry: (p) => 0.3 * (1 - old(p)),
  walk_jaunty: (p) => (p.skirt ? 0 : p.age < 40 ? 0.5 : 0.1), // (its high knee comes through a narrow skirt)
  walk_strut: (p) => (p.skirt ? 0 : p.age < 45 && !p.formal ? 0.8 : 0.1),
  walk_shoulders: (p) => (p.age < 50 && !p.formal ? 0.7 : 0.1),
  walk_shuffle: (p) => 0.1 + 1.5 * old(p),
  walk_stoop: (p) => 0.3 + 0.8 * old(p),
  walk_stiff: (p) => 0.15 + 1.2 * old(p),
};
/** what somebody has in their hands, for the walk and the bag arm */
export const carries = (props: readonly string[]) => (props.some((x) => x === 'handbag' || x === 'tote') ? 'bag' : props.some((x) => /^(newspaper|briefcase|shoppingBag|paperBag|umbrella|cigarette)$/.test(x)) ? 'thing' : '');
/** the hands put away: not with a bag or a paper in one */
const AWAY = /pockets|handsback|folded/;
/** the fastest a captured walk goes at ease (m/s, on the body it was made for): past about 1.6 times the pace it was filmed at, it strains */
export const easyPace = (lib: AnimLibrary, i: number) => Math.min(1.7, 1.6 * lib.clips[i].info.speed);
/** the captured walk this person has, or -1 where none is loaded (the stock walk stays) */
export function pickWalk(lib: AnimLibrary, p: Personality): number {
  if (OLD_WALK) return -1;
  // a person's own pace (the sim's) comes first: only walks that reach it at ease, the ones made for much faster going less likely
  const fits = (i: number) => { if (!p.pace) return 1; const e = easyPace(lib, i); return e < p.pace ? 0 : 1 / (1 + 3 * Math.max(0, e - p.pace - 0.25)); };
  const have = Object.entries(WALKS).map(([n, w]) => [n, lib.byName.get(n) ?? -1, p.carry && AWAY.test(n) ? 0 : w(p)] as const).filter(([, i]) => i >= 0).map(([, i, w]) => [i, w * fits(i)] as const).filter(([, w]) => w > 0);
  let x = trait(p) * have.reduce((s, [, w]) => s + w, 0);
  for (const [i, w] of have) { x -= w; if (x <= 0) return i; }
  return have.length ? have[have.length - 1][0] : lib.byName.get('walk_brisk') ?? -1; // (faster than any: the brisk one)
}

/** The leads' own walks, after their sheets: Teddy "unhurried patrol pace", Delphine "a long, unbroken stride that eats blocks", Nick "a slow, heavy, rolling walk". */
export const LEAD_WALK: Record<string, string> = { 'char.teddy_arce': 'walk_neutral', 'char.delphine_moore': 'walk_proud', 'char.nick_varelas': 'walk_heavy' };

/** A cast sheet's words for how somebody walks, as one of the captured walks. The first that fits; '' if the words say nothing of it. */
export function walkFromWords(words: string): string {
  const w = words.toLowerCase(), is = (re: RegExp) => re.test(w);
  if (is(/\bcane\b|\bstick\b/)) return 'walk_cane_r';
  if (is(/limp/)) return 'walk_limp_l';
  if (is(/swagger|strut/)) return 'walk_strut';
  if (is(/waddle|sweating/)) return 'walk_belly';
  if (is(/heavy|plod|rolling|bow-legged/)) return 'walk_heavy';
  if (is(/shuffl|flat-footed/)) return 'walk_shuffle';
  if (is(/stiff/)) return 'walk_stiff';
  if (is(/bounc|springy/)) return 'walk_jaunty';
  if (is(/jitter|nervous/)) return 'walk_reserved';
  if (is(/long|graceful|upright|purposeful/)) return 'walk_proud';
  if (is(/impatient|rapid|fast|brisk|quick|eager/)) return 'walk_brisk';
  if (is(/careful|quiet|neat|small|light/)) return 'walk_reserved';
  if (is(/amble|slow|deliberate/)) return 'walk_handsback';
  if (is(/even|measured|steady|unhurried|stride|pace/)) return 'walk_neutral';
  return '';
}
