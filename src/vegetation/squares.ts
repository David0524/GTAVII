/**
 * Herald and Greeley Squares, and the plaza of 1411 Broadway (vegetation stream, 2026-12-24). The map data leaves two trees in one and one in the other. Layout
 * seen by research 2, though in no picture of the 1970s: Greeley Square in a color postcard of the 1950s and a slide of the 1960s has two
 * rows, about five trees a side, three to four stories high, round an open paved middle; Herald Square has a tree each side of the clock
 * monument (postcard) and full crowns on both sides of the path in the later 1980s. The number for 1974 is inferred, the species a guess. ?vegsquaresold: as the data has them.
 */
const OLD = typeof location !== 'undefined' && location.search.includes('vegsquaresold');
/** a street tree placed by hand: streetPlan leaves it as it is */
export const KEEP = 1;
/** [x, z, height, crown radius]: smaller than Madison Square's, in shallow beds over the subway */
export const SQUARES: number[][] = [
  [-343, -975.5, 16.2, 4.6], [-342.6, -963.6, 14.6, 4.1], // Herald, east of the clock monument (the data has two on its west side)
  [-312.1, -803, 13.8, 3.8], [-314.1, -791.5, 14.8, 4.1], [-314, -784.5, 15.2, 4.2], [-314, -763.8, 14.4, 4], // Greeley, Sixth Avenue side (the data has one more)
  [-311.9, -809.6, 13.6, 3.7], [-306.8, -795.9, 14.9, 4.1], [-303.6, -786.8, 15.4, 4.3], [-299.7, -775.7, 14.2, 4], [-300, -766.3, 14.6, 4], // Greeley, Broadway side; all a meter inside the hoop fence (four stood on or beside its line)
];
/**
 * The plaza of 1411 Broadway, W 39th to W 40th (exteriors 5 and streets, 2026-12-25): bare paving with about five small trees in a loose row
 * along its Broadway edge, 4 to 5 m high with narrow crowns, as an aerial photograph of summer 1970 shows them. The species (honey
 * locust) and the pits level with the paving are guesses. Clear of the flagpoles at (-518.6, -1356.5) and (-518.9, -1364).
 */
export const PLAZA_1411: number[][] = [[0.07, 5], [0.4, 5.5], [0.53, 4.7], [0.8, 5.3], [0.93, 4.9]].map(([t, h]) => [+(-508.2 - 16.4 * t - 1.45).toFixed(1), +(-1315.8 - 60 * t + 0.4).toFixed(1), h, h * 0.27]);
/** parks.json trees [x, z, h, r, kind, flag] with the squares' planes added; skipped where the data already has one within 4 m */
export const plantSquares = (trees: number[][]): number[][] => (OLD ? trees : [...trees, ...SQUARES.filter(([x, z]) => trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 60) && !trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 4)).map(([x, z, h, r]) => [x, z, h, r, 0, 0]),
  ...(trees.some((t) => Math.hypot(t[0] + 516, t[1] + 1345) < 400) ? PLAZA_1411.map(([x, z, h, r]) => [x, z, h, r, 2, 0, KEEP]) : [])]);
