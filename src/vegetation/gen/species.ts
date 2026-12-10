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
  /** growth bias added to each new direction: y up (+) or droop (-) */
  tropism: number;
  /** number of trunk splits forced at the crown base (0: single leader) */
  leaders: number;
  /** leaf-card edge (m), cards per twig node, twig radius (m) under which nodes carry leaves */
  card: number; cardsPerNode: number; leafR: number;
  /** card shape in the atlas tile: width/height */
  cardAspect: number;
  /** bark uv repeat around the trunk per metre of circumference, and along per metre */
  barkU: number; barkV: number;
  /** foliage base tint (linear) used by previews and impostor fallbacks */
  leafTint: [number, number, number];
}

export const SPECIES: Species[] = [
  {
    kind: 0, key: 'plane', H: 21, crownBase: 0.27, crownWidth: 0.5, envelope: 'plane', trunkR: 0.5, pipe: 2.25,
    clumps: 26, clumpR: 3.2, attractors: 2600, influence: 3.6, kill: 1.05, step: 0.55, tropism: 0.05, leaders: 3,
    card: 1.4, cardsPerNode: 2.2, leafR: 0.05, cardAspect: 1, barkU: 0.9, barkV: 0.6, leafTint: [0.09, 0.13, 0.04],
  },
  {
    kind: 1, key: 'elm', H: 23, crownBase: 0.28, crownWidth: 0.5, envelope: 'vase', trunkR: 0.5, pipe: 2.2,
    clumps: 34, clumpR: 3.0, attractors: 2600, influence: 3.8, kill: 1.1, step: 0.6, tropism: 0.02, leaders: 4,
    card: 1.2, cardsPerNode: 2.2, leafR: 0.045, cardAspect: 1, barkU: 1.2, barkV: 0.8, leafTint: [0.08, 0.12, 0.035],
  },
  {
    kind: 2, key: 'locust', H: 11, crownBase: 0.32, crownWidth: 0.42, envelope: 'open', trunkR: 0.17, pipe: 2.3,
    clumps: 14, clumpR: 1.6, attractors: 1200, influence: 2.4, kill: 0.7, step: 0.36, tropism: 0.08, leaders: 2,
    card: 0.8, cardsPerNode: 2, leafR: 0.022, cardAspect: 1, barkU: 1.4, barkV: 0.9, leafTint: [0.12, 0.16, 0.04],
  },
  {
    kind: 3, key: 'pinoak', H: 13, crownBase: 0.22, crownWidth: 0.34, envelope: 'cone', trunkR: 0.2, pipe: 2.3,
    clumps: 22, clumpR: 1.7, attractors: 1500, influence: 2.6, kill: 0.75, step: 0.4, tropism: -0.04, leaders: 0,
    card: 0.85, cardsPerNode: 2, leafR: 0.022, cardAspect: 1, barkU: 1.3, barkV: 0.9, leafTint: [0.07, 0.11, 0.035],
  },
];

export const speciesByKind = (k: number): Species => SPECIES[Math.max(0, Math.min(3, k | 0))];
