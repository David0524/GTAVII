/**
 * Economy depth: a 10-real-hour player on narrative's story (5 seeds), hour by hour, against the REAL catalogue.
 * For each hour: cash per lead, where the hour's money came from, and what's left in the catalogue a lead could
 * still want and afford. Flags: BROKE (can't afford a box of ammo plus the cheapest real gun), SATURATED (every
 * personal good is affordable: the only goals left are property).
 * npx tsx tools/gameplay/economyDepth.ts → docs/gameplay_economy_depth.json
 */
import fs from 'node:fs';
import { runPlaythrough } from '../../src/gameplay/economy/sim';
import { storyFromNarrative, sideFromNarrative } from '../../src/gameplay/economy/story';
import { DEFAULT_CONTENT } from '../../src/gameplay/data/defaults';
import { DEFAULT_BUSINESSES } from '../../src/gameplay/economy/property';
import { SHOWROOM, PRICE } from '../../src/gameplay/cars/ownership';
import { HOME_UPGRADES } from '../../src/gameplay/index';
import { loadLuxury } from '../../src/gameplay/economy/luxury';

const F = 'src/gameplay/tests/fixtures/narrative/';
const STORY = storyFromNarrative(JSON.parse(fs.readFileSync(F + 'missions.json', 'utf8')).missions);
const SIDE = sideFromNarrative(JSON.parse(fs.readFileSync(F + 'side.json', 'utf8')).side);
const $ = (c: number) => Math.round(c / 100);
const HOURS = Number(process.argv[2] ?? 10);

type Want = { id: string; cents: number; kind: string; lead?: string[] };
const items = (DEFAULT_CONTENT.items as any[]).filter((i) => i.price > 0);
const guns: Want[] = items.filter((i) => i.kind === 'weapon').map((i) => ({ id: i.id, cents: i.price, kind: 'weapon' }));
const outfits: Want[] = (DEFAULT_CONTENT.outfits as any[]).filter((o) => o.price > 0).map((o) => ({ id: o.id, cents: o.price, kind: 'outfit' }));
const showroom = new Set(['coupe', 'luxury', 'limousine']);
const cars: Want[] = [...Object.entries(PRICE).filter(([k]) => !showroom.has(k)).map(([k, v]) => ({ id: `used.${k}`, cents: v, kind: 'car' })), ...SHOWROOM.map((s) => ({ id: s.model, cents: s.price, kind: 'car' }))];
const home: Want[] = Object.entries(HOME_UPGRADES).map(([k, v]) => ({ id: `home.${k}`, cents: v, kind: 'home' }));
const biz: Want[] = DEFAULT_BUSINESSES.map((b) => ({ id: b.id, cents: b.price, kind: 'business' }));
const ups: Want[] = DEFAULT_BUSINESSES.flatMap((b) => b.upgrades.map((u: any) => ({ id: `${b.id}.${u.id}`, cents: u.cost, kind: 'upgrade' })));
// narrative's luxury goods and the home ladder (content/luxury.json): the middle of the catalogue
const LUX = loadLuxury(JSON.parse(fs.readFileSync(F + 'luxury.json', 'utf8')));
const luxury: Want[] = LUX.goods.map((g) => ({ id: g.id, cents: g.price, kind: `lux.${g.slot}`, lead: g.leads }));
const homesWant: Want[] = LUX.homes.map((h) => ({ id: h.id, cents: h.buy ?? (h.rent ? h.rent.cents * (h.rent.per === 'week' ? 4 : 1) : 0), kind: h.buy ? 'home (buy)' : 'home (a month)', lead: [h.lead] })).filter((w) => w.cents > 0);
const PERSONAL = [...guns, ...outfits, ...cars, ...home, ...luxury, ...homesWant];
const personal = PERSONAL;
const all = [...personal, ...biz, ...ups];
const ammoBox = Math.min(...items.filter((i) => i.kind === 'ammo').map((i) => i.price));
const cheapGun = Math.min(...guns.filter((g) => g.cents >= 5000).map((g) => g.cents));

const edges = [0, 100, 1000, 5000, 20000, 100000, Infinity];
const bands = edges.slice(0, -1).map((a, i) => {
  const b = edges[i + 1], inBand = all.filter((x) => x.cents >= a * 100 && x.cents < b * 100);
  return { band: `$${a}–${b === Infinity ? '∞' : '$' + b}`, n: inBand.length, kinds: [...new Set(inBand.map((x) => x.kind))].join(', ') };
});
console.log('catalogue by price band:'); console.table(bands);

const SEEDS = [1974, 7, 99, 3, 42];
const cats = ['mission', 'side', 'property', 'crime', 'legal', 'gamble'] as const;
const rows: any[] = [];
let prev: ReturnType<typeof runPlaythrough>[] | null = null;
for (let h = 1; h <= HOURS; h++) {
  const runs = SEEDS.map((seed) => runPlaythrough({ seed, story: STORY, side: SIDE, realHours: h }));
  const mean = (f: (i: number) => number) => SEEDS.reduce((a, _, i) => a + f(i), 0) / SEEDS.length;
  // the sim reports earned and final in cents
  const hourEarn = Object.fromEntries(cats.map((c) => [c, $(mean((i) => runs[i].earned[c] - (prev ? prev[i].earned[c] : 0)))]));
  const per = Object.fromEntries(Object.keys(runs[0].final).map((l) => {
    const c = mean((i) => runs[i].final[l]), cash = c / 100;
    const personal = PERSONAL.filter((x) => !x.lead?.length || x.lead.includes(l)), all = [...personal, ...biz, ...ups];
    const affordable = personal.filter((x) => x.cents <= c).length;
    const next = all.filter((x) => x.cents > c).sort((a, b) => a.cents - b.cents)[0];
    const state = c < ammoBox + cheapGun ? 'BROKE' : affordable === personal.length ? 'SATURATED' : 'ok';
    return [l, { cash: Math.round(cash), affordable: `${affordable}/${personal.length}`, next: next ? `${next.id} $${$(next.cents)}` : '—', state }];
  }));
  rows.push({ hour: h, hourEarn, leads: per, bought: runs[0].bought.map((b) => `${b.id}@${b.realHour.toFixed(1)}`) });
  console.log(`h${h} earned/h ${JSON.stringify(hourEarn)}`);
  for (const [l, v] of Object.entries(per) as [string, any][]) console.log(`   ${l.padEnd(9)} $${String(v.cash).padStart(6)} ${v.state.padEnd(9)} personal ${v.affordable} next: ${v.next}`);
  prev = runs;
}
fs.writeFileSync('docs/gameplay_economy_depth.json', JSON.stringify({ hours: HOURS, seeds: SEEDS, catalogueBands: bands, ammoBox: $(ammoBox), cheapGun: $(cheapGun), personalTotal: $(personal.reduce((a, b) => a + b.cents, 0)), rows }, null, 1));
