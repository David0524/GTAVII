/**
 * 381 to 387 Fifth Avenue as one front (exteriors 6, after a photograph): the house door of 385 stands at the south end, between the shop and the party wall.
 * Lisle's street door (interior.lisle_office, house 1364) moves there from the middle, and the generated rooms of 1364, 1036 and 1623 go: their shops are drawn windows.
 * And 127 to 133 W 30th (exteriors 3: the Greeley Arcade Building, six bays with an arch): the door of Varelas & Co. moves from the middle into the third bay from the west.
 * On any index, again without harm; then bakeCuts.ts, bakeBelow.ts, goneBays.ts, bayfloors.ts, shopfronts.ts.   npx tsx tools/interiors/lisleDoor.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../src/interiors/indexFormat';
const F = path.resolve(import.meta.dirname, '../../public/data/interiors/index.json'), raw = fs.readFileSync(F, 'utf8'), I = JSON.parse(raw) as WireIndex, ID = 'interior.lisle_office', T = 2.0; let out = 0, moved = 0;
for (const b of I.b as unknown[][]) if ([1364, 1036, 1623].includes(b[0] as number)) for (const u of b[14] as (number | string)[][]) { if (u[13] === ID) { if (u[6] !== T) { u[6] = T; moved++; } } else if (!u[13] && !((u[11] as number) & GONE)) { u[11] = (u[11] as number) | GONE; out++; } }
/** the door waits in its old place until exteriors 3's six bays are in the same tree: then 8.48 (the arch's bay), and the tools above again */
const ARCADE = 8.48; let arcade = 0; for (const b of I.b as unknown[][]) if (b[0] === 2821) for (const u of b[14] as (number | string)[][]) if (u[13] === 'interior.varelas_office' && u[6] !== ARCADE) { u[6] = ARCADE; arcade++; }
fs.writeFileSync(F, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : '')); console.log(`Lisle's street door ${moved ? 'moved to' : 'is at'} ${T} m along the front; ${out} generated rooms taken out; Varelas & Co.'s ${arcade ? 'moved' : 'in place'}`);
