/**
 * Everything the city's records and the game hold for one block (or some of its lots).
 *   npx tsx tools/research/lot.ts 859            whole block, readable
 *   npx tsx tools/research/lot.ts 859 85 86 87   only those lots
 *   --json   as JSON      --photos   also fetch the 1980s photographs into data/raw/research/photos (never commit them)
 * "stood 1974" goes by records only: check it against a photograph before writing it down as a find.
 */
import fs from 'node:fs';
import path from 'node:path';
import { CACHE, area, box, city, edge, gameBuildings, overlap, photoLinks, stood1974 } from './lib.ts';

const args = process.argv.slice(2), nums = args.filter((a) => /^\d+$/.test(a)).map(Number), block = nums[0], only = new Set(nums.slice(1));
if (!block) { console.error('usage: lot.ts <block> [lot...] [--json] [--photos]'); process.exit(1); }
const c = await city(), game = gameBuildings();
const mine = c.buildings.filter((b) => b.block === block && (!only.size || only.has(b.lot)));
const used = new Set<number>();
const list = mine.map((b) => {
  const hits = game.map((g) => ({ g, a: overlap(b.poly, g.poly) })).filter((h) => h.a > 0.1 * Math.min(b.area, h.g.area) && h.a > 5).sort((x, y) => y.a - x.a);
  const stood = stood1974(b, c), q = box(b.poly);
  if (stood !== 'no') hits.forEach((h) => used.add(h.g.id));
  return {
    lot: b.lot, bin: b.bin, name: b.name, stood1974: stood, built: b.year || null, demolished: b.demolished || (b.historic ? 'yes, year unknown' : null), heightM: b.heightM || null, areaM2: Math.round(b.area),
    box: { x: [+q.minX.toFixed(1), +q.maxX.toFixed(1)], z: [+q.minZ.toFixed(1), +q.maxZ.toFixed(1)] }, outline: b.poly[0].map((p) => p.map((v) => +v.toFixed(1))),
    game: hits.map(({ g, a }) => ({ id: g.id, coversPct: Math.round((100 * a) / b.area), insidePct: Math.round((100 * a) / g.area), heightM: +g.heightM.toFixed(1), floors: g.floors, year: g.year, style: g.style, standIn: g.standIn })),
  };
}).sort((a, b) => a.lot - b.lot);
const lots = [...c.pluto.entries()].filter(([k]) => +k.slice(1, 6) === block && (!only.size || only.has(+k.slice(6)))).map(([k, r]) => ({ lot: +k.slice(6), address: r.address, built: +r.yearbuilt || null, altered: [r.yearalter1, r.yearalter2].map(Number).filter(Boolean), floors: +r.numfloors || null, buildings: +r.numbldgs || 0, class: r.bldgclass, historicDistrict: r.histdist, landmark: r.landmark })).sort((a, b) => a.lot - b.lot);
const jobs = (c.jobs.get(String(block)) ?? []).filter((j) => !only.size || only.has(+j.lot));
const seen = new Set<string>(), jobList = jobs.filter((j) => { const k = j.job__; if (seen.has(k)) return false; seen.add(k); return true; }).map((j) => ({ type: j.job_type === 'DM' ? 'demolition' : 'new building', filed: j.pre__filing_date, address: `${j.house__} ${j.street_name}`.replace(/\s+/g, ' '), lot: +j.lot, bin: j.bin__, storeysThen: +j.existingno_of_stories || null, heightFtThen: +j.existing_height || null, status: j.job_status_descrp }));
const grew = (c.alterations.get(String(block)) ?? []).filter((j) => (!only.size || only.has(+j.lot)) && +j.existing_height > 8 && +j.proposed_height > 0 && (+j.proposed_height - +j.existing_height > 4 || +j.existingno_of_stories !== +j.proposed_no_of_stories)).map((j) => ({ filed: j.pre__filing_date, address: `${j.house__} ${j.street_name}`.replace(/\s+/g, ' '), lot: +j.lot, bin: j.bin__, before: `${+j.existingno_of_stories} st, ${+j.existing_height} ft`, after: `${+j.proposed_no_of_stories} st, ${+j.proposed_height} ft`, status: j.job_status_descrp }));
const lpc = (c.lpc.get(String(block)) ?? []).filter((r) => !only.size || only.has(+r.lot));
// game buildings on this block's ground that rest on nothing the records say stood in 1974
const all = c.buildings.filter((b) => b.block === block);
const loose = only.size ? [] : game.filter((g) => !used.has(g.id) && all.some((b) => overlap(b.poly, g.poly) > 0.3 * g.area)).map((g) => ({ id: g.id, x: Math.round(g.c[0]), z: Math.round(g.c[1]), areaM2: Math.round(g.area), heightM: +g.heightM.toFixed(1), floors: g.floors, year: g.year, style: g.style, standIn: g.standIn }));
const lotNos = [...new Set([...list.map((b) => b.lot), ...lots.map((l) => l.lot), ...jobList.map((j) => j.lot)])] // lots known only from a filing: houses lost before 1996
 .filter((l) => l < 1000).sort((a, b) => a - b);
const photos = lotNos.map((l) => ({ lot: l, links: photoLinks(block, l) }));
if (args.includes('--photos')) {
  const dir = path.join(CACHE, 'photos', String(block)); fs.mkdirSync(dir, { recursive: true });
  for (const p of photos) {
    const f = path.join(dir, `${p.lot}_1980s.jpg`); if (fs.existsSync(f) || fs.existsSync(f + '.none')) continue;
    const r = await fetch(p.links[0].url, { headers: { 'User-Agent': 'building-history-research/0.1' } });
    if (r.status === 404) fs.writeFileSync(f + '.none', ''); else if (!r.ok) { console.error(`photo server answered ${r.status}: stopping`); break; } else fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    await new Promise((s) => setTimeout(s, 500)); // one at a time, gently
  }
  console.error(`photos in ${dir}`);
}
void area;
if (args.includes('--json')) console.log(JSON.stringify({ block, lots, buildings: list, gameWithoutRecord: loose, jobs: jobList, heightChanged: grew, landmarks: lpc, photos }, null, 1));
else {
  const mid = mine[0] ? edge(mine[0].poly[0][0]) : 0;
  console.log(`BLOCK ${block}  (first lot ${mid} m inside the playable edge; negative = outside)\n\nTAX LOTS TODAY`);
  for (const l of lots) console.log(`  ${l.lot}  ${l.address}  built ${l.built ?? '-'}${l.altered.length ? ` altered ${l.altered.join('/')}` : ''}  ${l.floors ?? '-'} fl  ${l.class}${l.landmark ? `  LANDMARK ${l.landmark}` : ''}${l.historicDistrict ? `  ${l.historicDistrict}` : ''}`);
  console.log('\nBUILDINGS IN THE RECORDS (now and demolished) against the game');
  for (const b of list) console.log(`  lot ${b.lot} BIN ${b.bin} ${b.name}  1974: ${b.stood1974}  built ${b.built ?? '-'}  gone ${b.demolished ?? '-'}  ${b.heightM ?? '-'} m  ${b.areaM2} m2  x ${b.box.x.join('..')} z ${b.box.z.join('..')}\n${b.game.map((g) => `      game ${g.id}: covers ${g.coversPct}%  ${g.heightM} m ${g.floors} fl ${g.year} ${g.style}${g.standIn ? ' STAND-IN' : ''}`).join('\n') || '      game: nothing here'}`);
  if (!only.size) console.log('\nGAME BUILDINGS WITH NO 1974 RECORD UNDER THEM'); for (const g of loose) console.log(`  ${g.id} at ${g.x},${g.z}  ${g.areaM2} m2 ${g.heightM} m ${g.floors} fl ${g.year} ${g.style}${g.standIn ? ' STAND-IN' : ''}`);
  console.log('\nDEMOLITION AND NEW BUILDING FILINGS'); for (const j of jobList) console.log(`  ${j.filed} ${j.type} ${j.address} lot ${j.lot} was ${j.storeysThen ?? '-'} st ${j.heightFtThen ?? '-'} ft  ${j.status}`);
  if (grew.length) { console.log('\nHEIGHT CHANGED BY AN ALTERATION (before -> planned; the filing may never have been built)'); for (const j of [...new Map(grew.map((x) => [x.address + x.before + x.after, x])).values()]) console.log(`  ${j.filed} ${j.address} lot ${j.lot}: ${j.before} -> ${j.after}  ${j.status}`); }
  console.log('\nLANDMARK RECORDS'); for (const r of lpc) console.log(`  lot ${r.lot} ${r.des_addres} ${r.date_combo} ${r.arch_build} | ${r.style_prim} | ${r.mat_prim}, ${r.mat_sec} | altered ${r.altered} ${r.alt_date_1} | ${r.build_nme} | ${r.hist_dist} ${r.lm_orig}`);
  console.log(`\nPHOTOGRAPHS: 1980s https://80snyc.bdon.org/photos/1/${String(block).padStart(5, '0')}/<lot, 4 digits>.jpg  lots ${lotNos.join(' ')}`);
}
