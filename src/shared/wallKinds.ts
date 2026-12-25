/**
 * What a recorded house's walls are made of (building research, docs/research/buildings on its two branches). A tile's WALL section names the kind
 * and the clean color for the houses research has seen; the others keep the look of their style. Colors are linear light. They come from
 * research's COLORS_EAST.md, measured against limestone in the same picture: red brick 1.3 to 2.2 times redder and 0.2 to 0.7 as light,
 * tan brick 1.0 to 1.4 and 0.7 to 0.9. Soot comes on top in the shader.
 */
export const enum Wall { None = 0, RedBrick = 1, BrownBrick = 2, TanBrick = 3, WhiteBrick = 4, GrayBrick = 5, PaleStone = 6, GrayStone = 7, Brownstone = 8, Glass = 9, Ribbon = 10, Metal = 11 }
export const WALL_NAMES = ['none', 'red brick', 'brown brick', 'tan brick', 'white brick', 'gray brick', 'pale stone', 'gray stone', 'brownstone', 'glass', 'ribbon windows', 'metal panel'] as const;
type RGB = [number, number, number];
/** clean wall color; for glass the opaque panels between the floors, for ribbon windows the bands */
export const WALL_COLORS: Record<number, RGB> = {
  [Wall.RedBrick]: [0.33, 0.16, 0.12],
  [Wall.BrownBrick]: [0.22, 0.135, 0.095],
  [Wall.TanBrick]: [0.46, 0.37, 0.28],
  [Wall.WhiteBrick]: [0.58, 0.57, 0.53],
  [Wall.GrayBrick]: [0.35, 0.32, 0.29],
  [Wall.PaleStone]: [0.54, 0.49, 0.41],
  [Wall.GrayStone]: [0.36, 0.34, 0.31],
  [Wall.Brownstone]: [0.17, 0.095, 0.065],
  [Wall.Glass]: [0.085, 0.095, 0.095],
  [Wall.Ribbon]: [0.5, 0.47, 0.41],
  [Wall.Metal]: [0.4, 0.41, 0.41],
};
/** The mesh carries condition (0 to 4), kind (0 to 15) and the floors of a pale stone base (0 to 7) in one number, so no vertex gets bigger. */
export const packCondition = (cond: number, w?: { kind: number; base: number }) => cond + (w ? 8 * w.kind + 128 * w.base : 0);
/** glass, ribbon windows, metal panels: no cornice, fire escape or air conditioner in the window */
export const isModernWall = (kind = 0) => kind >= Wall.Glass;
