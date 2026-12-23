/**
 * Death and arrest, measured: what each outcome costs (cash, savings, items, hours) across wallets and heat.
 * Headless, the real facade; 200 runs per row (the attendants' cut and the desk are random).
 * npx tsx tools/gameplay/outcomesBench.ts  →  docs/gameplay_outcomes_report.json
 */
import fs from 'node:fs';
import { rig } from '../../src/gameplay/tests/harness';

const T = 'char.teddy_arce', N = 'char.nick_varelas', RUNS = 200;
const $ = (c: number) => +(c / 100).toFixed(2);
const mins = (r: ReturnType<typeof rig>) => r.g.clock.clock.day * 1440 + r.g.clock.clock.minutes;
const out: any = { wasted: [], arrested: [] };

for (const wallet of [1000, 10000, 100000]) {
  let lost = 0, debt = 0, ammo = 0, hrs = 0, before = 0;
  for (let i = 0; i < RUNS; i++) {
    const r = rig(); r.g.inv.ensure(T).money = wallet; r.g.inv.give(T, 'item.ammo_38', 50);
    const a0 = r.g.inv.ensure(T).items.get('item.ammo_38') ?? 0, m0 = mins(r); before += a0;
    r.g.outcomes.wasted(T, [0, 0]);
    lost += wallet - r.g.inv.ensure(T).money; debt += r.g.outcomes.debt.get(T) ?? 0; ammo += a0 - (r.g.inv.ensure(T).items.get('item.ammo_38') ?? 0); hrs += (mins(r) - m0) / 60;
  }
  out.wasted.push({ wallet: $(wallet), cashLost: $(lost / RUNS), pctOfWallet: +(100 * lost / RUNS / wallet).toFixed(1), debt: $(debt / RUNS), looseRounds: +(before / RUNS).toFixed(0), roundsLost: +(ammo / RUNS).toFixed(1), hours: +(hrs / RUNS).toFixed(1) });
}

for (const heat of [1, 3, 5]) for (const pad of [0, 0.5]) for (const how of ['desk', 'lawyer', 'bail', 'night'] as const) {
  let cash = 0, other = 0, hrs = 0, back = 0, ok = 0, avail = 0, kept = 0;
  for (let i = 0; i < RUNS; i++) {
    const r = rig(); r.g.inv.ensure(T).money = 50000; r.g.inv.ensure(T).savings = 0; r.g.inv.give(T, 'item.snub', 1);
    r.g.policeSys.setPayoff('pct.gramercy', pad);
    const n0 = r.g.inv.ensure(N).money + r.g.inv.ensure(N).savings, m0 = mins(r);
    r.g.outcomes.arrested(T, 'pct.gramercy', heat, ['shooting']);
    if (!r.g.outcomes.custody!.options.includes(how)) continue;
    avail++;
    if (!r.g.release(how, how === 'bail' ? N : undefined)) { r.g.release('night'); }
    else ok++;
    cash += 50000 - r.g.inv.ensure(T).money; other += n0 - (r.g.inv.ensure(N).money + r.g.inv.ensure(N).savings); hrs += (mins(r) - m0) / 60;
    if (r.g.inv.ensure(T).items.get('item.snub')) back++;
    if (r.g.outcomes.held(T, 'pct.gramercy').length) kept++;
  }
  if (!avail) { out.arrested.push({ heat, payoff: pad, how, available: false }); continue; }
  out.arrested.push({ heat, payoff: pad, how, available: true, succeeded: +(ok / avail).toFixed(2), cashLost: $(cash / avail), otherLeadPaid: $(other / avail), hours: +(hrs / avail).toFixed(1), gunBack: +(back / avail).toFixed(2), stillHeld: +(kept / avail).toFixed(2) });
}
fs.writeFileSync('docs/gameplay_outcomes_report.json', JSON.stringify(out, null, 1));
console.table(out.wasted); console.table(out.arrested);
