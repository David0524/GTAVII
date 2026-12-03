/** Escape-time table: every level x strategy x seeded start (tools/gameplay/escapeSim.ts has the method). */
import fs from 'node:fs';
import { TIER_HEAT, TIER_DECAY, HIDE, TIER_NAMES } from '../../src/gameplay/police/police';
import { escapeRun, LEVELS, STRATS, STARTS, HEAT, BAND, TACTIC_BAND, type Strategy } from './escapeSim';

const run = escapeRun;
const rows: ReturnType<typeof run>[] = [];
if (process.env.TRACE) { const [l, st, si] = process.env.TRACE.split(','); const k = +(si ?? 0); run(+l, STARTS[k], st as Strategy, 1974 + k, !!process.env.NAIVE); process.exit(0); }
for (const naive of [false, true]) for (const level of LEVELS) for (const strat of STRATS) for (let s = 0; s < STARTS.length; s++) rows.push(run(level, STARTS[s], strat, 1974 + s, naive));
const tableFor = (naive: boolean) => LEVELS.map((level) => {
  const o: Record<string, unknown> = { level, band: BAND[level] };
  for (const strat of STRATS) {
    const rs = rows.filter((r) => r.level === level && r.strat === strat && ('naive' in r ? r.naive : false) === naive);
    const esc = rs.filter((r) => r.result === 'escaped').map((r) => r.t).sort((a, b) => a - b);
    o[strat] = { kinds: [...new Set(rs.flatMap((r) => ('kinds' in r ? r.kinds : []) as string[]))].sort(), peakUnits: Math.max(...rs.map((r) => ('peakUnits' in r ? r.peakUnits : 0) as number)), escaped: `${esc.length}/${rs.length}`, median: esc.length ? esc[esc.length >> 1] : null, caught: rs.filter((r) => r.result === 'caught').length, cap: rs.filter((r) => r.result === 'cap').length };
  }
  return o;
});
const table = tableFor(false), naiveTable = tableFor(true);
for (const [name, tb] of [['skilled (knows every unit)', table], ['naive (only units in sight)', naiveTable]] as const) { console.log(name); console.table(tb.map((r) => ({ level: r.level, band: (r.band as number[]).join('–'), ...Object.fromEntries(STRATS.map((s) => { const x = r[s] as { escaped: string; median: number | null; caught: number; cap: number }; return [s, `${x.median ?? '—'} s (${x.escaped}${x.caught ? `, ${x.caught} caught` : ''}${x.cap ? `, ${x.cap} cap` : ''})`]; })) }))); }
fs.writeFileSync('docs/gameplay_escape_report.json', JSON.stringify({ method: 'see tools/gameplay/escapeSim.ts header', tierNames: TIER_NAMES, tacticBand: TACTIC_BAND, heatByLevel: HEAT, tierHeat: TIER_HEAT, tierDecay: TIER_DECAY, hide: HIDE, bands: BAND, table, naiveTable, rows }, null, 1));
