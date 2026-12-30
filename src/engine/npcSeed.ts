/**
 * The body for a part the story names: the stick-up man is a man, the wife on the stoop a woman (M1's stick-up "man" came as a woman in a
 * dotted blouse). A body's sex follows from its seed, so this takes the first seed from the given one on that fits the name; a part whose name
 * says nothing (a shopper, a commuter) keeps its own.
 */
import { generateAppearance } from '../characters/body/appearance';

const MAN = /(man|men|husband|boy|groom|doorman|watchman|bellhop|porter|brother_in_law|muscle|mover|mugger|snatcher|firebug)$/, WOMAN = /(woman|women|wife|girl|milliner|fit_model)$/;
/** 1 a man, 0 a woman (Appearance.sex), null: either */
export function sexOf(part: string): 0 | 1 | null { return WOMAN.test(part) ? 0 : MAN.test(part) ? 1 : null; }
export function npcSeed(part: string, seed: number): number {
  const want = sexOf(part); if (want === null) return seed;
  for (let k = 0; k < 40; k++) { const s = (seed + k * 7919) >>> 0; if (generateAppearance(s).sex === want) return s; }
  return seed;
}
