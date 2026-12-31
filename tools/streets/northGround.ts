/** Lays the ground of src/world/streets/northGround.ts into public/data/chunks:  npx tsx tools/streets/northGround.ts [--write]   Safe to run again; afterwards curbTrash.ts. */
import { BLOCKS, broadwayNorth, DUFFY, ISLE47, NORTH } from '../../src/world/streets/northGround';
import { apply } from './plan1974';
type P = [number, number]; const [x0, x1, z0, z1] = NORTH, write = process.argv.includes('--write'), frame: P[][] = [[[x0, z0], [x1, z0], [x1, z1 + 0.02], [x0, z1 + 0.02]]];
const go = (q: Omit<Parameters<typeof apply>[0], 'streets'>) => { const r = apply({ streets: [], ...q }); if (write) r.write(); console.log(`${r.paved.toFixed(0)} m2, ${r.strokes} strokes in ${[...r.chunks.keys()].join(', ')}${write ? '' : ' (not written)'}`); };
go({ pave: [frame] }); go({ close: [...BLOCKS, DUFFY, ISLE47].map((p) => [p]) });
// paint, SEEN on the photographs: Seventh in six lanes with short white dashes, Broadway in four, crossings two thin white lines, no stripes; FIRE LANE before the island is left out
const S7 = [-6.67, -3.33, 0, 3.33, 6.67], BW = [-3.6, 0, 3.6], run = (x: (z: number) => number, a: number, b: number): P[] => { const n = 6; return Array.from({ length: n + 1 }, (_, i): P => { const z = a + ((b - a) * i) / n; return [x(z), z]; }); };
const cross = (z: number): { w: number; at: P[] }[] => [z, z - 3.1].flatMap((q) => [{ w: 0.3, at: [[broadwayNorth(q) - 7.3, q], [broadwayNorth(q) + 7.3, q]] as P[] }, { w: 0.3, at: [[-618.8, q], [-599.2, q]] as P[] }]), over = (x: number, z: number): { w: number; at: P[] }[] => [x, x + 3.1].map((q) => ({ w: 0.3, at: [[q, z - 5], [q, z + 5]] as P[] }));
go({ wipe: [frame], dashes: [[-1887, -1944], [-1964, -1999]].flatMap(([a, b]) => [...S7.map((o) => run(() => -609 + o, a, b)), ...BW.map((o) => run((z) => broadwayNorth(z) + o, a, b))]), lines: [...cross(-1880.4), ...cross(-1945.6), ...cross(-1960.4), ...over(-598.2, -1954), ...over(-672.6, -1954)] });
