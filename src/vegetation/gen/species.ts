/**
 * Species definitions for the 1974 tree kit (vegetation stream). Kinds match public/data/parks.json field 4:
 *   0 London plane (Platanus × acerifolia): dominant in Madison Square and Bryant Park, many street trees
 *   1 American elm (Ulmus americana): the park's big vase-shaped elms
 *   2 honey locust (Gleditsia triacanthos): the open, fine-leaved street tree of the 1960s/70s plantings
 *   3 pin oak (Quercus palustris): street tree, central leader, drooping lower limbs
 * All dimensions are metres at the reference height H; instances scale to the data's height.
 */
export type Envelope = 'plane' | 'vase' | 'open' | 'cone';

export interface Species {
  kind: 0 | 1 | 2 | 3;
  key: 'plane' | 'elm' | 'locust' | 'pinoak';
  /** reference tree height (m); the bake is generated at this size, instances scale it */
  H: number;
  /** height of the first scaffold limbs, as a fraction of H */
  crownBase: number;
  /** crown half-width as a fraction of H */
  crownWidth: number;
  envelope: Envelope;
  /** trunk radius at breast height (m) */
  trunkR: number;
  /** pipe-model exponent (2 = area preserving; higher = thinner parents) */
  pipe: number;
  /** space colonisation; attractors fall in `clumps` foliage masses (0: uniform), clumpR in m */
  clumps: number; clumpR: number;
  attractors: number; influence: number; kill: number; step: number;
  /** growth bias added to each new direction: y up (+) or droop (-); `tropismGrad` adds (y/H - 0.5) × grad
   *  (pin oak: lower limbs droop, upper ascend); `droop` pulls down by (distance from the axis / crown width)² (elm) */
  tropism: number; tropismGrad: number; droop: number;
  /** number of trunk splits forced at the crown base (0: single leader), and their length in growth steps */
  leaders: number; leaderSteps: number;
  /** leaf-card edge (m), cards per twig node, twig radius (m) under which nodes carry leaves */
  card: number; cardsPerNode: number; leafR: number;
  /** card shape in the atlas tile: width/height */
  cardAspect: number;
  /** bark uv repeat around the trunk per metre of circumference, and along per metre */
  barkU: number; barkV: number;
  /** foliage base tint (linear) used by previews and impostor fallbacks */
  leafTint: [number, number, number];
  /** a young or street tree's own form: how fine its wood, gaps and masses are beside a park tree's (1) */
  small?: number;
}

export const SPECIES: Species[] = [
  {
    kind: 0, key: 'plane', H: 21, crownBase: 0.34, crownWidth: 0.5, envelope: 'plane', trunkR: 0.5, pipe: 2.25,
    clumps: 26, clumpR: 3.2, attractors: 2600, influence: 3.6, kill: 1.05, step: 0.55, tropism: 0.05, tropismGrad: 0, droop: 0.1, leaders: 3, leaderSteps: 3,
    // 1.1 m sprays of ~43 leaves (15-24 cm); was 1.4 m cards of 7 leaves ~38 cm wide. Same crown coverage
    card: 1.1, cardsPerNode: 3.1, leafR: 0.05, cardAspect: 1, barkU: 0.9, barkV: 0.6, leafTint: [0.09, 0.13, 0.04],
  },
  {
    kind: 1, key: 'elm', H: 23, crownBase: 0.22, crownWidth: 0.62, envelope: 'vase', trunkR: 0.5, pipe: 2.2,
    clumps: 40, clumpR: 3.0, attractors: 3400, influence: 3.8, kill: 1.0, step: 0.6, tropism: 0.06, tropismGrad: 0, droop: 0.45, leaders: 4, leaderSteps: 9,
    card: 1.25, cardsPerNode: 2.6, leafR: 0.06, cardAspect: 1, barkU: 1.2, barkV: 0.8, leafTint: [0.08, 0.12, 0.035],
  },
  {
    kind: 2, key: 'locust', H: 11, crownBase: 0.32, crownWidth: 0.42, envelope: 'open', trunkR: 0.17, pipe: 2.3,
    clumps: 14, clumpR: 1.6, attractors: 1200, influence: 2.4, kill: 0.7, step: 0.36, tropism: 0.08, tropismGrad: 0, droop: 0.1, leaders: 2, leaderSteps: 3,
    card: 0.85, cardsPerNode: 2.3, leafR: 0.022, cardAspect: 1, barkU: 1.4, barkV: 0.9, leafTint: [0.12, 0.16, 0.04],
  },
  {
    kind: 3, key: 'pinoak', H: 13, crownBase: 0.22, crownWidth: 0.34, envelope: 'cone', trunkR: 0.2, pipe: 2.3,
    clumps: 30, clumpR: 1.7, attractors: 2600, influence: 2.4, kill: 0.6, step: 0.36, tropism: 0.0, tropismGrad: 0.6, droop: 0, leaders: 0, leaderSteps: 0,
    card: 0.95, cardsPerNode: 3.4, leafR: 0.035, cardAspect: 1, barkU: 1.3, barkV: 0.9, leafTint: [0.07, 0.11, 0.035],
  },
];

/**
 * Street trees, 5 to 9 m: a young tree is not an old one shrunk (at 40% a plane's 18 cm leaves were 7 cm, packed in tight clumps).
 * Leaves and sprays keep their size, so a small crown is a few hundred sprays with sky between them, on wrist-thick limbs.
 */
export const STREET_FORMS: Species[] = [
  { ...SPECIES[0], small: 0.42, H: 8, crownBase: 0.34, crownWidth: 0.29, trunkR: 0.1, clumps: 11, clumpR: 1.05, attractors: 460, influence: 1.9, kill: 0.5, step: 0.28, tropism: 0.1, droop: 0.04, leaders: 3, leaderSteps: 3, card: 0.84, cardsPerNode: 1.7, leafR: 0.016 },
  { ...SPECIES[2], small: 0.42, H: 7.5, crownBase: 0.34, crownWidth: 0.32, trunkR: 0.08, clumps: 10, clumpR: 1.05, attractors: 420, influence: 1.9, kill: 0.5, step: 0.28, tropism: 0.08, leaders: 2, leaderSteps: 3, card: 0.74, cardsPerNode: 1.65, leafR: 0.014 },
];
/** a park plane of 25 to 40 years: taller than wide, a few ascending limbs, loose masses with sky between. The old dome made small was a ball on a stick */
export const YOUNG_FORMS: Species[] = [
  { ...SPECIES[0], small: 0.68, H: 13, crownBase: 0.26, crownWidth: 0.36, trunkR: 0.19, clumps: 13, clumpR: 1.75, attractors: 900, influence: 2.8, kill: 0.8, step: 0.42, tropism: 0.12, droop: 0.05, leaders: 3, leaderSteps: 5, card: 1, cardsPerNode: 2.6, leafR: 0.028 },
];
/** every form a tree can take; the first four are the species themselves (their index is the texture layer) */
export const FORMS: Species[] = [...SPECIES, ...STREET_FORMS, ...YOUNG_FORMS];

export const speciesByKind = (k: number): Species => SPECIES[Math.max(0, Math.min(3, k | 0))];
