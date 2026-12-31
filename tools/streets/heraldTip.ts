/** Herald Square's island, its south end: the map's park beds run out there in slivers a hand wide, dark wedges between the paving. They become sidewalk and their low fence goes (the 1974 paving there is GUESSED).
 *    npx tsx tools/streets/heraldTip.ts [--write]      Safe to run again, on any map. Then tools/vegetation/lawns.ts. */
import fs from 'node:fs'; import { apply } from './plan1974';
type P = [number, number]; const RING: P[] = [[-350.6, -943.5], [-339.2, -943.5], [-339.2, -922.5], [-350.6, -922.5]], write = process.argv.includes('--write');
const r = apply({ streets: [], flat: [[RING]], keepPaint: true }); if (write) r.write();
const F = 'public/data/parks.json', parks = JSON.parse(fs.readFileSync(F, 'utf8')) as { rails: number[][] }, at = (x: number, z: number) => x > RING[0][0] && x < RING[1][0] && z > RING[0][1] && z < RING[2][1];
const kept = parks.rails.filter(([a, b, c, d]) => !at((a + c) / 2, (b + d) / 2) && !(Math.hypot(c - a, d - b) < 0.05 && Math.hypot(a + 345, b + 933) < 14) /* what is left of a length cut at the edge */); console.log(`${[...r.chunks.keys()].join(', ') || 'no chunk'} paved, ${parks.rails.length - kept.length} lengths of fence gone${write ? '' : ' (not written)'}`);
if (write) { parks.rails = kept; fs.writeFileSync(F, JSON.stringify(parks)); }
