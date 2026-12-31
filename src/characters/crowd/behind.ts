/** The last look at somebody made up on the spot: with the clothes this archetype gives them, could they be taken for a girl from behind (body/adult.ts)? Then the next
 *  person who can't. The baked people have been looked at one by one (tests/crowd-adults.test.ts) */
import { adultSeed, girlishFromBehind } from '../body/adult';
import { generateAppearance } from '../body/appearance';
import { generateOutfit } from '../wardrobe/outfit';
import { KIND, personSeed } from '../persons';
export const outfitOf = (seed: number, archetype?: string) => { const a = generateAppearance(seed); return generateOutfit(seed ^ 0x5bd1e995, { sex: a.sex, age: a.age, archetype }); };
export function grownSeed(seed: number, archetype?: string, tall?: 'scan' | 'own'): number {
  const kind = !!KIND[(archetype ?? '').replace(/^npc\./, '')], next = (s: number) => (kind ? personSeed(archetype, s) : adultSeed(s, tall)); let s = next(seed);
  for (let k = 1; k < 24; k++) { if (!girlishFromBehind(generateAppearance(s), outfitOf(s, archetype))) return s; s = next((Math.imul(seed ^ k, 0x9e3779b1) + k) >>> 0); } return s;
}
