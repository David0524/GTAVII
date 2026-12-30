/**
 * The hack bureau's door opened into the building next to it: it moves to the front Exteriors keep for it on W 33rd St, north side
 * (building 5335). And two story rooms at the addresses narrative and oversight settled (24 Dec): the closed beauty shop at 221 W 37th St, north side,
 * and Feld Frocks at 240 W 37th St. The units they leave become an office lobby and a showroom; the hotel stair at 221 moves to
 * the west end of its front. Edits public/data/interiors/index.json in place; can be run again without harm. Then run
 * clearHeroes.ts and bakeCuts.ts.
 *   npx tsx tools/interiors/moveRooms.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import type { WireIndex } from '../../src/interiors/indexFormat';
const FILE = path.resolve(import.meta.dirname, '../../public/data/interiors/index.json'), raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex;
type U = (number | string)[];
const units = (id: number) => (I.b.find((b) => (b as unknown[])[0] === id) as unknown[])[14] as U[], kind = (k: string) => { const i = I.kinds.indexOf(k); if (i < 0) throw new Error(k); return i; }, hero = kind('hero');
const FELD = 'interior.feld_loft', BEAUTY = 'interior.beauty_shop';
{ // Feld Frocks: 1489 (No. 252) -> 294 (No. 240), in place of its lobby
  const from = units(1489), to = units(294), i = from.findIndex((u) => u[13] === FELD), j = to.findIndex((u) => u[0] === kind('office_lobby'));
  if (i < 0) console.log(`${FELD}: moved already`);
  else {
    const L = to[j], f = from[i];
    from[i] = [kind('office_lobby'), ...f.slice(1, 12), 1489024, '', 91.98, 1];
    to[j] = [hero, (L[1] as number) + 1, L[2], L[3], 10, 18, 5, 1.6, 0, L[9], L[10], 4, f[12], FELD, 0, 1];
    console.log(`${FELD}: building 294, x ${to[j][1]}`);
  }
}
{ // the beauty shop: 3817 (520 Eighth Ave, south side) -> 2842 (No. 221, north side)
  const from = units(3817), to = units(2842), i = from.findIndex((u) => u[13] === BEAUTY);
  if (i < 0) console.log(`${BEAUTY}: moved already`);
  else {
    const f = from[i], s = to[0];
    from[i] = [kind('garment_showroom'), ...f.slice(1, 6), 0.92, 0.95, 0, f[9], f[10], 4, 3817024, '', (from.find((u) => u[10] === f[10] && u !== f)?.[14] as number) ?? 0, 1, 'b3817u19'];
    // front from x -705.8 to -716.7, units run west: the shop first, the stair hall after it
    to[0] = [s[0], -712.0, ...s.slice(2)]; to[0][14] = 36.23;
    to.push([hero, -706.4, s[2], s[3], 5, 16, 2.5, 1.6, 0, s[9], s[10], 4, f[12], BEAUTY, 0, 1]);
    console.log(`${BEAUTY}: building 2842`);
  }
}
{ // the hack bureau: 5323 (a wall shared with 5321) -> 5335, W 33rd St between Sixth and Seventh
  const HACK = 'interior.taxi_bureau', from = units(5323), to = units(5335), i = from.findIndex((u) => u[13] === HACK);
  if (i < 0) console.log(`${HACK}: moved already`);
  else { const f = from.splice(i, 1)[0]; to.push([hero, -433.23, -832.05, 3.1405, f[4], f[5], 4.5, 1.6, 0, 0.82, f[10], 4, f[12], HACK, 0, 1]); console.log(`${HACK}: building 5335`); }
  const b = I.b.find((q) => (q as unknown[])[0] === 5335) as unknown[]; b[16] = ((b[16] ?? []) as number[][]).filter((d) => Math.hypot(d[0] + 437.73, d[1] + 832.03) > 1.8);   // its locked service door stood in the same place
}
fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
