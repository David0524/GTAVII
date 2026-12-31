/**
 * The story is playable: all 32 main missions begin and finish, in story order, for every ending, whether the player goes
 * straight on or idles for days in between. (After narrative's walk, narrative/tools/mission_walk.)
 * Real here: MissionRuntime, the world clock and its date hold, the dialogue with its locks, choices and effects, places.
 * Simulated: a player who does what each step asks. Fights, chases, driving and doors are taken as done, so this proves
 * that the story's logic holds, not that each step is fun or even playable (tests/missionGate.test.ts holds those).
 * STORY_CONTENT=<dir> walks another checkout's content.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, leadAt, legVehicle, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { advance, setTime, worldClock } from '../src/world/Clock';

const C = process.env.STORY_CONTENT ?? 'content', read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const recs = new Map((read(`${C}/places.json`).places as PlaceRec[]).map((p) => [p.id, p])), interiors = read(`${C}/interiors.json`).interiors;
const places = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const MAIN = fs.readdirSync(`${C}/missions`).filter((f) => f.endsWith('.json')).map((f) => read(`${C}/missions/${f}`) as MissionDef).sort((a, b) => a.number! - b.number!);
const seeds = fs.existsSync(`${C}/relationship_seeds.json`) ? read(`${C}/relationship_seeds.json`).seeds : {};
const dialogue = new Map<string, unknown>();
const lines = (id: string) => { if (!dialogue.has(id)) { const f = `${C}/dialogue/${id.replace(/^dlg\./, '')}.json`; dialogue.set(id, fs.existsSync(f) ? read(f) : null); } return dialogue.get(id) as never; };
const ENDINGS = ['flag.ledger_to_prosecutor', 'flag.ledger_to_press', 'flag.ledger_kept', 'flag.ledger_burned'];
const turn = () => new Promise((r) => setImmediate(r));

interface Walk { st: NarrativeState; order: string[]; stuck: string | null; pay: Map<string, number>; items: string[]; leads: string[] }
/** `ending`: which option of M29's choice; `pick`: the option taken everywhere else (the last one there is, if fewer). */
async function walk(o: { ending: number; pick: number; idleDays?: number; start?: Partial<NarrativeState>; date?: string }): Promise<Walk> {
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: { ...seeds }, ...o.start }, p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, vehicleId: null as string | null, interior: null as string | null, where: undefined as { ids: string[]; units: string[] } | undefined };
  const out: Walk = { st, order: [], stuck: null, pay: new Map(), items: [], leads: [] }; let script = '', clockDate = '';
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: worldClock.minutes, date: worldClock.date }), state: () => st, loadDialogue: async (id) => { script = id; return lines(id); }, say: async () => { advance(1); },
    choose: async (_t, c) => { const k = Math.min(script === 'dlg.m29_choice' ? o.ending : o.pick, c.length - 1); return String(c[k].disabled ? c.findIndex((x) => !x.disabled) : k); },
    objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e) => { if (e.result === 'failed') out.stuck ??= `failed: ${e.reason}`; }, addMoney: () => {}, money: () => 1e7, payLead: (l, c) => out.pay.set(l, (out.pay.get(l) ?? 0) + c), giveItem: (i) => { out.items.push(i); return true; },
    waitTo: (t) => { const m = +t.slice(0, 2) * 60 + +t.slice(3); advance((m - worldClock.minutes + 1440) % 1440); }, setDate: (d) => { if (d > worldClock.date) worldClock.date = d; }, switchLead: async (lead) => { p.lead = lead; out.leads.push(lead); return true; },
    placeMissionVehicle: (r) => r, missionVehicle: () => ({ x: p.x, z: p.z, state: 'ok' }), combatBegin: () => true, combatState: () => ({ done: true, failed: null }), witnessBegin: () => true, witnessOutcome: () => 'stopped', systemBegin: () => true, systemState: () => ({ done: true, failed: null }),
  };
  const warn = console.warn; console.warn = () => {};
  try {
    const rt = new MissionRuntime(host, places, new Map(MAIN.map((m) => [m.id, structuredClone(m)])), interiors, recs);
    const pass = (minutes: number) => advance(minutes);
    const go = (ref?: string) => { const w = ref ? rt.resolve(ref) : null; if (w) { p.x = w.x; p.z = w.z; } p.interior = null; p.where = undefined; if (ref?.startsWith('interior.')) { p.interior = 'hero'; p.where = { ids: [ref], units: [] }; } };
    worldClock.date = o.date ?? '1974-06-21'; setTime('20:15');
    for (let guard = 0; guard < MAIN.length + 5; guard++) {
      const left = MAIN.filter((m) => !String(st.missions[m.id] ?? '').startsWith('done')); if (!left.length) break;
      let m: MissionDef | undefined;
      for (let t = 0; t < 48 * 130 && !(m = left.find((x) => rt.status(x.id) === 'available')); t++) { go(); p.x = p.z = 1e6; pass(30); rt.update(1); } // far from every start: time goes by
      if (!m) { out.stuck = `${left[0].id} never opens (act ${st.act}, ${worldClock.date})`; break; }
      p.lead = m.playAs ?? p.lead; p.inCar = false; rt.begin(rt.missions.get(m.id)!); clockDate = worldClock.date;
      let last = -1;
      for (let k = 0; k < 4000 && rt.active; k++) {
        const a = rt.active, x = a.def.objectives[a.idx];
        if (a.idx !== last) {
          last = a.idx;
          if (x.type !== 'switch_to') assert.equal(p.lead, leadAt(a.def, a.idx) ?? p.lead, `${m.id} ${x.id}: played by the wrong lead`);
          if (x.type === 'switch_to' && !x.cut) p.lead = (x.character ?? x.target)!;
          const car = x.type === 'enter_vehicle' ? x.vehicle ?? 'any' : legVehicle(a.def, a.idx); if (car) { p.inCar = true; p.vehicleId = car; } // told to get back in, he does
          if (x.type === 'enter_interior') { p.inCar = false; go([x.to, x.marker, x.at].find((r) => r?.startsWith('interior.')) ?? x.marker); }
          if (x.type === 'dialogue' && x.marker) { p.inCar = false; go(x.marker); }
        }
        if (!['dialogue', 'enter_interior', 'switch_to', 'enter_vehicle'].includes(x.type) && !(x.type === 'wait' && x.until)) { const at = x.route ? x.route[a.leg ?? 0] : x.to ?? x.at ?? x.marker ?? x.herd?.to; if (at) go(at); }
        const told = (a as { said?: string }).said; if (told?.startsWith('interior.') && !p.where?.ids.includes(told)) { p.inCar = false; go(told); } // "Go into the Corwin": he does
        rt.useDone(); // "throw the main switch": he does
        rt.update(0.5); pass(0.25); await turn();
      }
      if (rt.active) { out.stuck = `${m.id} ${rt.active.def.objectives[rt.active.idx].id} (${rt.active.def.objectives[rt.active.idx].type}) never finishes`; break; }
      if (out.stuck) { out.stuck = `${m.id}: ${out.stuck}`; break; }
      out.order.push(m.id); void clockDate;
      if (o.idleDays) pass(o.idleDays * 1440);
    }
  } finally { console.warn = warn; }
  return out;
}

const inOrder = (w: Walk) => { for (const id of w.order) for (const need of MAIN.find((m) => m.id === id)!.requires?.missionsDone ?? []) assert.ok(w.order.indexOf(need) < w.order.indexOf(id), `${id} before ${need}`); };

test('every ending: all 32 main missions begin and finish, in order', async () => {
  for (const [i, flag] of ENDINGS.entries()) {
    let got: Walk | null = null; const tried: string[] = [];
    for (let pick = 0; pick < 4 && !got; pick++) {
      const w = await walk({ ending: i, pick });
      assert.equal(w.stuck, null, `ending ${flag}, option ${pick}`); assert.equal(w.order.length, 32); assert.equal(w.st.act, 3); inOrder(w);
      assert.equal(ENDINGS.filter((f) => w.st.flags[f]).length, 1, 'one ending, never two');
      tried.push(ENDINGS.find((f) => w.st.flags[f])!); if (w.st.flags[flag]) got = w;
    }
    assert.ok(got, `${flag} was never reached; got ${tried}`);
  }
});

test('days of idling between missions lose nothing: the calendar runs on, and the story\'s jobs wait', async () => {
  for (const idleDays of [3, 40]) { const w = await walk({ ending: 2, pick: 0, idleDays }); assert.equal(w.stuck, null, `${idleDays} idle days`); assert.equal(w.order.length, 32); }
});

test('an old save goes on: stuck in Act 1 after M9, or its calendar already past the dates', async () => {
  const done = Object.fromEntries(MAIN.filter((m) => m.number! <= 9).map((m) => [m.id, 'done']));
  for (const date of ['1974-07-05', '1974-08-20']) { const w = await walk({ ending: 2, pick: 0, date, start: { act: 1, missions: { ...done } } }); assert.equal(w.stuck, null, date); assert.equal(w.order.length, 23); }
  const skipped = await walk({ ending: 2, pick: 0, date: '1974-07-20', start: { act: 1, missions: { 'mission.dusk_on_broadway': 'done' } } });
  assert.equal(skipped.stuck, null, 'a save that slept through July'); assert.equal(skipped.order.length, 31);
});

test('along the way each lead is paid his own share and gets what the story gives', async () => {
  const w = await walk({ ending: 1, pick: 0 });
  type R = { moneyByLead?: Record<string, number>; moneyIf?: { flag: string; lead: string; money: number }[] };
  for (const lead of ['char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas']) assert.ok(w.pay.get(lead)! > 0, lead);
  const base = (lead: string) => MAIN.reduce((n, m) => n + (((m.rewards ?? {}) as R).moneyByLead?.[lead] ?? 0), 0) * 100;
  assert.equal(w.pay.get('char.delphine_moore')! - base('char.delphine_moore'), MAIN.flatMap((m) => ((m.rewards ?? {}) as R).moneyIf ?? []).filter((x) => x.lead === 'char.delphine_moore' && w.st.flags[x.flag]).reduce((n, x) => n + x.money, 0) * 100);
  for (const it of ['item.revolver_service', 'item.print_wurtz_nick', 'item.corwin_master_keys']) assert.ok(w.items.includes(it), it);
});

test('a player ahead of the calendar is offered the day the story goes on, and it does go on then', () => {
  const st: NarrativeState = { act: 1, flags: {}, missions: { 'mission.dusk_on_broadway': 'done', 'mission.night_desk': 'done' }, relationships: {} }, clock = { minutes: 600, date: '1974-06-22' };
  const rt = new MissionRuntime({ player: () => ({ x: 1e6, z: 1e6, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => clock, state: () => st } as unknown as MissionHost, places, new Map(MAIN.map((m) => [m.id, structuredClone(m)])), interiors, recs);
  const g = rt.storyGap(); assert.ok(g && g.date > clock.date, JSON.stringify(g)); clock.date = g.date; clock.minutes = g.minutes; assert.equal(rt.status(g.mission), 'available'); assert.equal(rt.storyGap(), null, 'open today: nothing to skip');
  // until 31 Dec a job that opened later the same day was no gap; missions 2 played M3 to its end about 4 AM with M4 at 8, and nothing told the player where or when
  // the story goes on. Now every wait of more than an hour is one, and in the first five jobs any wait at all
  const from = g.minutes; clock.minutes = 0; assert.deepEqual({ ...rt.storyGap(), where: undefined }, { date: g.date, minutes: from, mission: g.mission, where: undefined }); assert.ok(rt.storyGap()!.where, 'where it goes on');
  clock.minutes = from - 20; assert.ok(rt.storyGap(), 'twenty minutes before the third job'); clock.minutes = 23 * 60 + 30; assert.ok(rt.storyGap()!.date > g.date, 'its hours are over for today: tomorrow');
});

test('after M3 about four in the morning the card says that M4 opens at eight, and where; far into the story an hour is no wait', () => {
  const st: NarrativeState = { act: 1, flags: {}, missions: Object.fromEntries(MAIN.filter((m) => m.number! <= 3).map((m) => [m.id, 'done'])) as never, relationships: {} }, clock = { minutes: 245, date: '1974-06-25', weather: 'clear' };
  const rt = new MissionRuntime({ player: () => ({ x: 1e6, z: 1e6, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => clock, state: () => st } as unknown as MissionHost, places, new Map(MAIN.map((m) => [m.id, structuredClone(m)])), interiors, recs);
  const g = rt.storyGap()!; assert.equal(g.mission, 'mission.surcharge'); assert.equal(g.date, '1974-06-25'); assert.equal(g.minutes, 480); assert.match(g.where!, /Feld/); clock.minutes = 480; assert.equal(rt.storyGap(), null);
  const m = MAIN.find((q) => q.number === 21)!, l = new MissionRuntime({ player: () => ({ x: 1e6, z: 1e6, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => clock, state: () => ({ act: 3, flags: Object.fromEntries((m.requires?.flags ?? []).map((f) => [f, true])), missions: Object.fromEntries(MAIN.filter((q) => q.number! < 21).map((q) => [q.id, 'done'])), relationships: {} }) } as unknown as MissionHost, places, new Map(MAIN.map((q) => [q.id, structuredClone(q)])), interiors, recs);
  clock.date = m.requires!.dateRange![0]; clock.minutes = 19 * 60 - 50; assert.equal(l.storyGap(), null); clock.minutes = 19 * 60 - 70; assert.equal(l.storyGap()?.mission, m.id);
});
