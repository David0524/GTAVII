/** npx tsx tools/exteriors/raisedground.ts > docs/exteriors/raised_ground.json: where feet stand higher than the terrain, for engine's ground, physics and people.
 *  Rectangles in world x, z; `h` meters over the sidewalk (terrain height at the sidewalk beside it, x of `sidewalkX`, same z, plus the curb's 0.15). */
import { FLIGHTS, LAND, LINE, RISE, TREAD, UP } from '../../src/world/exteriors/herald/pennPlaza';
export const X = -644.75, Z = -687.8, LEN = 111; // Two Penn's Seventh Avenue face: d meters out from it, s meters north from its south end
const r = (s0: number, s1: number, d0: number, d1: number, h: number, what: string) => ({ what, x: [X + d0, X + d1].map((v) => +v.toFixed(3)), z: [Z - s1, Z - s0].map((v) => +v.toFixed(3)), h: +h.toFixed(3) });
const D1 = LINE - 3 * TREAD, D2 = D1 - LAND, D3 = D2 - 3 * TREAD, mid = (D1 + D2) / 2;
export const walk = [r(0, LEN, 0, D3, UP, 'platform'), ...FLIGHTS.flatMap(([a, b]) => [...[0, 1, 2].map((i) => r(a, b, LINE - (i + 1) * TREAD, LINE - i * TREAD, (i + 1) * RISE, 'step')), r(a, b, D2, D1, 3 * RISE, 'landing'), ...[0, 1, 2].map((i) => r(a, b, D2 - (i + 1) * TREAD, D2 - i * TREAD, (i + 4) * RISE, 'step'))])];
const gaps: [number, number][] = []; { let s = 0; for (const [a, b] of FLIGHTS) { gaps.push([s, a]); s = b; } gaps.push([s, LEN]); }
export const solid = gaps.flatMap(([a, b]) => [r(a, b, mid, LINE, 1.02, 'planter'), r(a, b, D3 - 0.4, mid, 1.72, 'planter')]);
if (process.argv[1]?.endsWith('raisedground.ts')) console.log(JSON.stringify({ places: [{ name: "Two Penn Plaza's forecourt on Seventh Avenue", switch: 'PLAZA_LIVE in src/world/exteriors/herald/pennPlaza.ts', sidewalkX: +(X + LINE + 1.2).toFixed(3), walk, solid }] }, null, 1).replace(/\[\n\s+(-?[\d.]+),\n\s+(-?[\d.]+)\n\s+\]/g, '[$1, $2]'));
