/** Do the masses of docs/research/buildings/masses/ overlap each other, or a game building they do not replace?   npx tsx tools/research/masscheck.ts [block...] */
import fs from 'node:fs';
import { gameBuildings, overlap, area, type P } from './lib.ts';
const dir = 'docs/research/buildings/masses/', want = process.argv.slice(2), game = gameBuildings(); let bad = 0;
for (const f of fs.readdirSync(dir).filter((x) => /^\d+\.json$/.test(x) && (!want.length || want.includes(x.slice(0, -5))))) {
  const B = JSON.parse(fs.readFileSync(dir + f, 'utf8')).buildings.map((b: any) => ({ ...b, poly: [b.parts[0].ring] as P[][] })), gone = new Set([...B.flatMap((b: any) => b.replaces), ...(JSON.parse(fs.readFileSync(dir + f, 'utf8')).remove ?? []).map((r: any) => r.id)]);
  const say = (t: string) => { bad++; console.log(f, t); };
  B.forEach((a: any, i: number) => { B.slice(i + 1).forEach((b: any) => { const o = overlap(a.poly, b.poly); if (o > 4) say(`${a.lot} ${a.address} and ${b.lot} ${b.address} overlap by ${o.toFixed(0)} m2`); });
    for (const g of game) if (!gone.has(g.id)) { const o = overlap(a.poly, g.poly); if (o > 6) say(`${a.lot} ${a.address} stands ${o.toFixed(0)} m2 into game ${g.id}${g.standIn ? ' (stand-in, not listed as replaced)' : ''}`); } });
  const left = [...gone].map((id) => game.find((g) => g.id === id)!).filter(Boolean).map((g) => ({ g, free: g.area - B.reduce((s: number, b: any) => s + overlap(b.poly, g.poly), 0) })).filter((q) => q.free > 60);
  for (const q of left) console.log(f, `note: ${q.free.toFixed(0)} of ${area(q.g.poly).toFixed(0)} m2 under game ${q.g.id} have no real building yet`);
}
console.log(bad ? `${bad} overlaps` : 'no overlaps');
