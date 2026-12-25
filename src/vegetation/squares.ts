/**
 * Herald and Greeley Squares (vegetation stream, 2026-12-24). The map data leaves two trees in one and one in the other. These are
 * small paved triangles with planting beds, so a handful of planes stands in the beds (the first of Greeley's moved in when its sidewalk on Sixth was laid wider). A guess: no picture or account of the 1974
 * planting was found (docs/refs/vegetation.md, "Missing"); change the list when one turns up. ?vegsquaresold: as the data has them.
 */
const OLD = typeof location !== 'undefined' && location.search.includes('vegsquaresold');
/** [x, z, height, crown radius]: smaller than Madison Square's, in shallow beds over the subway */
export const SQUARES: number[][] = [
  [-356, -962.4, 15.4, 4.3], [-352.2, -951.2, 14.2, 3.9], [-343, -975.5, 16.2, 4.6], [-342.6, -963.6, 14.6, 4.1], [-341.9, -950.6, 15, 4.2], // Herald
  [-314.5, -786.2, 15.2, 4.2], [-309.9, -805.9, 14.1, 3.8], [-305.1, -793.1, 15.8, 4.4], [-306.6, -778.8, 14.4, 4], // Greeley
];
/** parks.json trees [x, z, h, r, kind, flag] with the squares' planes added; skipped where the data already has one within 4 m */
export const plantSquares = (trees: number[][]): number[][] => (OLD ? trees : [...trees, ...SQUARES.filter(([x, z]) => trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 60) && !trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 4)).map(([x, z, h, r]) => [x, z, h, r, 0, 0])]);
