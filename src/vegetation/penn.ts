/**
 * Penn South, W 23rd to W 29th between Eighth and Ninth (vegetation stream, 2026-12-25). Its lawns, paths and trees are baked by
 * tools/vegetation/lawns.ts into the masks and grounds.json; the map data had slabs there with a few fenced beds, whose fences now lie
 * across open lawn: they go, and their hedges, ivy and litter with them. Opened in 1962, so its trees are twelve years in the ground.
 */
export const PENN = { x0: -1142, x1: -888, z0: -442, z1: -44 };
export const inPenn = (x: number, z: number) => x > PENN.x0 && x < PENN.x1 && z > PENN.z0 && z < PENN.z1;
/** parks.json rails without Penn South's: blanked, not removed, as their place in the list counts (railsides.bin) */
export const railsHere = (rails: number[][] = []): number[][] => rails.map((r) => (inPenn((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) ? [r[0], r[1], r[0], r[1]] : r));
