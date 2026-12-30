/**
 * docs/ECONOMY_TABLES.md: what things cost and what work pays in the game, for whoever writes a sum into a line.
 *   npx tsx tools/gameplay/economyTable.ts [content dir]
 */
import fs from 'node:fs';
import { ITEMS } from '../../src/gameplay/data/defaults';
import { SLOT_PRICE } from '../../src/gameplay/items/clothing';
import { DEFAULT_ACTIVITIES } from '../../src/gameplay/economy/activities';
import { TOKEN, CAB_FLAG, CAB_STEP } from '../../src/gameplay/meta/travel';
import { BAIL_CENTS } from '../../src/gameplay/meta/phoneDirectory';

/** content writes dollars, the game's own tables cents */
interface Priced { id: string; name?: string; price?: number | string }
interface Bonus { flag: string; money: number; lead: string }
interface Pay { money?: number; moneyByLead?: Record<string, number>; moneyIf?: Bonus[] }

const C = process.argv[2] ?? 'content';
const read = (f: string) => JSON.parse(fs.readFileSync(`${C}/${f}`, 'utf8'));
const usd = (c: number) => (c < 100 ? `${Math.round(c)}¢` : `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`);
const lead = (id: string) => id.replace('char.', '');

const goods = new Map<string, Priced>();
for (const i of ITEMS as Priced[]) if (Number(i.price)) goods.set(i.id, i);
let fromContent = 0;
function collect(v: unknown): void {
  if (Array.isArray(v)) { v.forEach(collect); return; }
  if (!v || typeof v !== 'object') return;
  const o = v as Priced;
  if (typeof o.id === 'string' && typeof o.price === 'number' && o.price > 0) { goods.set(o.id, { ...o, price: o.price * 100 }); fromContent++; } else Object.values(v).forEach(collect);
}
if (fs.existsSync(`${C}/items`)) for (const f of fs.readdirSync(`${C}/items`)) if (f.endsWith('.json')) collect(read(`items/${f}`));

const out: string[] = [
  '# What things cost and what work pays', '',
  "Made by `tools/gameplay/economyTable.ts` from the game's own tables; do not edit by hand. Where narrative's item files name a price, that price is used.", '',
  '## Things to buy', '', '| Item | Id | Price |', '|---|---|---|',
];
for (const g of [...goods.values()].sort((a, b) => a.id.localeCompare(b.id))) out.push(`| ${g.name ?? ''} | \`${g.id}\` | ${usd(Number(g.price))} |`);
out.push('', '## Clothes: the usual price by kind (a shop\'s better pieces cost more)', '', '| Kind | Price |', '|---|---|');
for (const [k, v] of Object.entries(SLOT_PRICE)) out.push(`| ${k} | ${usd(v)} |`);
out.push('', '## Getting about, and trouble', '', `- Subway token: ${usd(TOKEN)}`, `- Cab: ${usd(CAB_FLAG)} for the first fifth of a mile, ${usd(CAB_STEP)} for each one after`, '- Payphone: 10¢', `- Bail: ${usd(BAIL_CENTS)}`);

function pay(r: Pay | undefined): string {
  if (!r) return '0';
  const by = r.moneyByLead ? Object.entries(r.moneyByLead).map(([l, m]) => `${lead(l)} $${m}`).join(', ') : r.money ? `$${r.money}` : '0';
  const extra = (r.moneyIf ?? []).map((x) => `; ${x.money >= 0 ? '+' : '-'}$${Math.abs(x.money)} ${lead(x.lead)} if ${x.flag.replace('flag.', '')}`);
  return by + extra.join('');
}
for (const [dir, title] of [['missions', 'Main missions'], ['side', 'Side pieces']]) {
  const list = fs.readdirSync(`${C}/${dir}`).filter((f) => f.endsWith('.json')).map((f) => read(`${dir}/${f}`)).filter((m) => m.id && m.objectives);
  list.sort((a, b) => (a.number ?? 0) - (b.number ?? 0) || String(a.id).localeCompare(String(b.id)));
  out.push('', `## ${title}: pay`, '', '| Job | Pay |', '|---|---|');
  for (const m of list) out.push(`| ${m.number ? `M${m.number} ` : ''}${m.title} | ${pay(m.rewards)} |`);
}
out.push('', '## Repeatable jobs in the story: pay a shift', '', '| Job | Pay |', '|---|---|');
for (const a of read('activities.json').activities) {
  const sums = Object.entries((a.payout ?? {}) as Record<string, unknown>).filter(([, v]) => typeof v === 'number' || Array.isArray(v));
  out.push(`| ${a.title} | ${sums.map(([k, v]) => `${k} ${Array.isArray(v) ? `$${v[0]} to $${v[1]}` : `$${v}`}`).join(', ') || 'none'} |`);
}
out.push('', '## Money-making in the open city: pay a go', '', '| Work | Pay |', '|---|---|');
for (const a of DEFAULT_ACTIVITIES) if (a.payout) out.push(`| ${a.name} | ${a.payout.min === a.payout.max ? usd(a.payout.min) : `${usd(a.payout.min)} to ${usd(a.payout.max)}`} |`);

fs.writeFileSync('docs/ECONOMY_TABLES.md', `${out.join('\n')}\n`);
console.log(`${goods.size} goods (${fromContent} priced by content), ${out.length} lines`);
