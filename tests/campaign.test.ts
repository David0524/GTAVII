/**
 * The whole main story, day by day: every main mission becomes available, in the act and on the dates content gives it,
 * when the ones before it are done. It plays each one by its data only (objectives' and rewards' effects through the
 * real runtime), so it proves the story can be reached to its end, not that the objectives are playable.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

const all = fs.readdirSync('content/missions').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(`content/missions/${f}`, 'utf8')) as MissionDef).sort((a, b) => a.number! - b.number!);
const places = new Places(JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')), new Map(), new Map());

/** plays the story from June to October; returns the missions in the order they could be done */
function campaign() {
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} }, clock = { minutes: 0, date: '1974-06-21' }, order: string[] = [], pay = new Map<string, number>(), items: string[] = [];
  const host: MissionHost = { player: () => ({ x: 0, z: 0, lead: 'x', inCar: false, interior: null }), clock: () => clock, state: () => st, loadDialogue: async () => null, say: async () => {}, choose: async () => '0',
    objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {}, payLead: (l, c) => pay.set(l, (pay.get(l) ?? 0) + c), giveItem: (i) => { items.push(i); return true; }, setDate: (d) => { clock.date = d; } };
  const rt = new MissionRuntime(host, places, new Map(all.map((m) => [m.id, m])), [], new Map());
  const next = () => (rt as unknown as { next(): void }).next();
  for (let day = 0; day < 120 && order.length < all.length; day++) {
    for (clock.minutes = 0; clock.minutes < 1440; clock.minutes += 15) for (const m of all) if (!rt.active && rt.status(m.id) === 'available') { rt.begin(m); while (rt.active) next(); order.push(m.id); }
    const d = new Date(`${clock.date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); clock.date = d.toISOString().slice(0, 10);
  }
  return { st, order, pay, items };
}

test('the story reaches its end: all 32 main missions, through Act 3', () => {
  const r = campaign();
  assert.deepEqual(all.map((m) => m.id).filter((id) => !r.order.includes(id)), [], 'never available');
  assert.equal(r.st.act, 3);
});

test('along the way each lead is paid his own share and the story\'s things are handed over', () => {
  const r = campaign();
  type R = { moneyByLead?: Record<string, number>; moneyIf?: { flag: string; lead: string; money: number }[] };
  const due = (lead: string) => all.reduce((n, m) => { const w = (m.rewards ?? {}) as R; return n + (w.moneyByLead?.[lead] ?? 0) + (w.moneyIf ?? []).filter((x) => x.lead === lead && r.st.flags[x.flag]).reduce((k, x) => k + x.money, 0); }, 0) * 100;
  for (const lead of ['char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas']) { assert.ok(due(lead) > 0); assert.equal(r.pay.get(lead), due(lead), lead); }
  for (const it of ['item.revolver_service', 'item.print_wurtz_nick', 'item.corwin_master_keys']) assert.ok(r.items.includes(it), it);
  assert.ok(r.st.flags['flag.editor_neutralised'], 'the press ending needs it');
});
