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
const old = (p: Personality) => (p.age > 68 ? 1 : p.age > 58 ? (p.age - 58) / 10 : 0);
/** The heavy walk: chest up over the belly, a wider base, slower (released by oversight 24 Dec, on Nick's film). ?noheavywalk: heavy people walk like anybody else. */
export const HEAVY = !(typeof location !== 'undefined' && location.search.includes('noheavywalk'));
/** 0..1: a heavy person */
export const heavy = (p: { weight?: number }) => (HEAVY ? Math.min(1, Math.max(0, ((p.weight ?? 0.45) - 0.56) / 0.1)) : 0);
const man = (p: Personality) => (p.sex === 'f' ? 0 : 1);
/**
 * Nine in ten walk upright and differ in pace, step and arms; the men mostly on two real walkers (ACCAD), who were not playing anybody. A stoop only past 65, and slight. The acted
 * styles (depressed, angry, bent forward, strutting, arms folded, stiff) are out: played to the hilt by one performer, a street of them looked ill.
 */
const WALKS: Record<string, (p: Personality) => number> = {
  walk_man_a: (p) => 3.5 * man(p) * (1 - old(p)),
  walk_man_b: (p) => (p.formal ? 4 : 3) * man(p) * (1 - old(p)),
  // (walk_woman_a stays out until her standing knee straightens like the others': one leg keeps 5 degrees too many)
  walk_woman_a: () => 0,
  walk_neutral: (p) => (man(p) ? 2 : 3) * (1 - old(p)),
  walk_reserved: (p) => (man(p) ? 1 : 2) * (1 - 0.5 * old(p)),
  walk_proud: (p) => (p.formal ? 1 : man(p) ? 0.6 : 2) * (1 - 0.6 * old(p)),
  walk_pockets: (p) => 0.35 * man(p) * (1 - old(p)),
  walk_handsback: (p) => (p.age > 50 ? 0.2 * man(p) : 0),
  // (a likely one for a heavy build, not the rule for everybody over a weight: about half of the heaviest have it)
  walk_heavy: (p) => 5 * heavy(p),
  walk_old: (p) => 4 * old(p),
  walk_shuffle: (p) => 1.2 * old(p),
  // (walk_cane_r needs a cane in the hand: it is asked for by name, never drawn)
  walk_limp_l: (p) => 0.03 + 0.15 * old(p),
  walk_limp_r: (p) => 0.03 + 0.15 * old(p),
};
/** what somebody has in their hands, for the walk and the bag arm */
export const carries = (props: readonly string[]) => (props.includes('jacketOverArm') ? 'jacket' : props.includes('coffee') ? 'cup' : props.some((x) => x === 'handbag' || x === 'tote') ? 'bag' : props.some((x) => /^(envelope|book|lunchPail|lunchBag|rolledPaper|parcel|newspaper|briefcase|shoppingBag|paperBag|umbrella|cigarette)$/.test(x)) ? 'thing' : '');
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
  return have.length ? have[have.length - 1][0] : lib.byName.get('walk_man_b') ?? -1; // (faster than any: the quickest of them)
}

/** The leads' own walks, after their sheets: Teddy "unhurried patrol pace", Delphine "a long, unbroken stride that eats blocks", Nick "a slow, heavy, rolling walk". */
export const LEAD_WALK: Record<string, string> = { 'char.teddy_arce': 'walk_man_a', 'char.delphine_moore': 'walk_proud', 'char.nick_varelas': HEAVY ? 'walk_heavy' : 'walk_neutral' };

/** A cast sheet's words for how somebody walks, as one of the captured walks. The first that fits; '' if the words say nothing of it. */
export function walkFromWords(words: string): string {
  const w = words.toLowerCase(), is = (re: RegExp) => re.test(w);
  if (is(/\bcane\b|\bstick\b/)) return 'walk_cane_r';
  if (is(/limp/)) return 'walk_limp_l';
  if (is(/swagger|strut/)) return 'walk_proud';
  if (is(/waddle|sweating/)) return HEAVY ? 'walk_heavy' : 'walk_neutral';
  if (is(/heavy|plod|rolling|bow-legged/)) return HEAVY ? 'walk_heavy' : 'walk_neutral';
  if (is(/shuffl|flat-footed/)) return 'walk_shuffle';
  if (is(/stiff/)) return 'walk_reserved';
  if (is(/bounc|springy/)) return 'walk_man_b';
  if (is(/jitter|nervous/)) return 'walk_reserved';
  if (is(/long|graceful|upright|purposeful/)) return 'walk_proud';
  if (is(/impatient|rapid|fast|brisk|quick|eager/)) return 'walk_man_b';
  if (is(/careful|quiet|neat|small|light/)) return 'walk_reserved';
  if (is(/amble|slow|deliberate/)) return 'walk_man_b';
  if (is(/even|measured|steady|unhurried|stride|pace/)) return 'walk_neutral';
  return '';
}

/** a heavy walker's own beat and arm swing: 14 percent from the slowest to the quickest, so that no two walk alike (the other walks differ enough by which one it is) */
export const ownBeat = (p: Personality, walk: string) => (walk === 'walk_heavy' ? 0.93 + 0.14 * trait(p, 5) : 1);

/** the leads' own ways of standing about: Nick, a proud man in his good suit, clasps his hands in front of him or behind his back (in the trouser pockets they lay on the jacket) */
export const LEAD_RESTS: Record<string, string[]> = { 'char.nick_varelas': ['rest_clasped', 'rest_behind', 'rest_clasped', 'rest_plain'] };

/** the leads' habits (content/cast/leads.json): the first comes by itself while they stand or listen; any can be asked for by name, `Animator.habit`. Nick's ring and Delphine's bracelet mean
 *  a lie: they never come by themselves, a scene has to ask for them */
export const LEAD_HABITS: Record<string, string> = { 'char.nick_varelas': 'habit_cuff', 'char.teddy_arce': 'habit_medal', 'char.delphine_moore': 'habit_count' };
