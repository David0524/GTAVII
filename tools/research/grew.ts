/** Kept buildings that were raised after 1989, by the city's alteration filings: their height in 1974 was another one.
 *  Writes GREW_new.md; GREW.md itself was corrected by hand.   npx tsx tools/research/grew.ts */
import fs from 'node:fs';
import { city, gameBuildings, overlap, edge, FT, centroid } from './lib.ts';
const c = await city(), game = gameBuildings(), rows: string[][] = [], byBin = new Map(c.buildings.filter((b) => !b.historic).map((b) => [b.bin, b])), seen = new Set<string>();
for (const j of [...c.alterations.values()].flat()) {
  const b = byBin.get(j.bin__), h0 = +j.existing_height * FT, h1 = +j.proposed_height * FT, s0 = +j.existingno_of_stories, s1 = +j.proposed_no_of_stories;
  if (!b || !h0 || !h1 || h0 < 5 || h0 > 260 || h1 - h0 < 2 || s1 <= s0 || h1 / h0 < 1.04 || !/SIGNED OFF|PERMIT ISSUED/.test(j.job_status_descrp ?? '')) continue;
  if (edge(centroid(b.poly[0])) < -80 || Math.abs(b.heightM - h1) > Math.abs(b.heightM - h0) || Math.abs(b.heightM - h1) > 0.35 * h1) continue; // today's measured height must be nearer to the planned one: it was really built
  const g = game.filter((x) => !x.standIn && overlap(b.poly, x.poly) > 0.4 * x.area).sort((p, q) => q.heightM - p.heightM)[0]; if (!g || Math.abs(g.heightM - h0) < 2) continue;
  const k = j.bin__; if (seen.has(k)) continue; seen.add(k);
  rows.push([`${b.block}/${b.lot}`, `${j.house__} ${j.street_name}`.replace(/\s+/g, ' ').trim(), String(g.id), g.heightM.toFixed(1), `${s0} st, ${h0.toFixed(1)}`, `${s1} st, ${h1.toFixed(1)}`, b.heightM.toFixed(1), j.pre__filing_date, String(b.year || c.pluto.get(b.bbl)?.yearbuilt || '')]);
}
rows.sort((a, b) => Math.abs(+b[3] - parseFloat(b[4].split(', ')[1])) - Math.abs(+a[3] - parseFloat(a[4].split(', ')[1])));
fs.writeFileSync('docs/research/buildings/GREW_new.md', `# Buildings whose height in 1974 was not today's\n\nMade by \`tools/research/grew.ts\` from the city's alteration filings (since about 1989). Listed only when storeys were added, today's measured height fits the planned one (so it was built), and the game does not already have the old height. Heights in metres. The filing's old height is the owner's figure, not a measurement; changes between 1974 and 1989 are not covered.\n\n| Block/lot | Address in the filing | Game | Game height | Before (use this) | After | Measured today | Filed | Built |\n|---|---|---|---|---|---|---|---|---|\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`);
// CAUTION: compare the footprint record's last_edited_date with the filing date before use; an older measurement already shows the old height. GREW.md holds corrections made by hand: do not overwrite them.
console.log(rows.length); for (const r of rows) console.log(r.join(' | '));
