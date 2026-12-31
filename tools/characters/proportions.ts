/** Proportions table (lib/proportions.ts): npx tsx tools/characters/proportions.ts [ids or seeds, comma] [--pool] [--n 40: that many street seeds]. Marked: more than 2 standard deviations from the survey. */
import fs from 'node:fs'; import { initProportions, proportions, SURVEY, type Row } from './lib/proportions';
(async () => {
  await initProportions(fs); const a = process.argv.slice(2), n = a.includes('--n') ? +a[a.indexOf('--n') + 1] : 0, list = n ? Array.from({ length: n }, (_, i) => String(i + 1)) : (a[0] && !a[0].startsWith('--') ? a[0] : 'char.teddy_arce,char.delphine_moore,char.nick_varelas,443779575,2253819084,1422762592,2415085369,3929271828,535203442').split(',');
  const R: Row[] = []; for (const w of list) R.push(await proportions(/^\d+$/.test(w) ? +w : w, { pool: a.includes('--pool') }));
  const K = [...Object.keys(SURVEY), 'earFwd', 'pitch', 'roll'], f = (k: string, x: number) => (['cva', 'earFwd', 'pitch', 'roll'].includes(k) ? x.toFixed(0) : k === 'heads' || k === 'frontNeck' ? x.toFixed(2) : (x * 100).toFixed(1)), row = (h: string, c: string[]) => console.log(h.padEnd(22) + c.map((x) => x.padStart(11)).join(''));
  row('', K); for (const s of [0, 1]) row(s ? 'survey, women' : 'survey, men', K.map((k) => (SURVEY[k] ? `${f(k, SURVEY[k][s][0])}±${f(k, SURVEY[k][s][1])}` : '')));
  if (list.length <= 60 && !n) for (const r of R) row(`${r.who} ${r.male ? 'm' : 'w'} ${r.stature.toFixed(2)}`.slice(0, 21), K.map((k) => f(k, r.v[k]) + (Math.abs(r.z[k] ?? 0) > 2 ? '*' : ' ')));
  for (const s of [true, false]) { const G = R.filter((r) => r.male === s); if (!G.length) continue; const m = (k: string) => G.reduce((x, r) => x + r.v[k], 0) / G.length; row(`ours, ${s ? 'men' : 'women'} (${G.length})`, K.map((k) => f(k, m(k)))); row('  mean z', K.map((k) => (SURVEY[k] ? (G.reduce((x, r) => x + r.z[k], 0) / G.length).toFixed(1) : ''))); }
})();
