import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rig } from './harness';

const phone = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/narrative/phone.json'), 'utf8'));
const setup = (lead = 'char.teddy_arce') => {
  const r = rig(lead); r.g.loadPhone(phone); r.g.clock.clock.minutes = 20 * 60;
  r.g.inv.ensure(lead).money = 500; // $5
  return r;
};
const know = (r: ReturnType<typeof rig>, ch: string) => r.g.noteContact({ id: ch, name: ch, character: ch });

test('the phone book: only contacts written in this lead\'s Pocketbook (service numbers always); a dime from a booth, free at home', () => {
  const r = setup();
  const ids = () => r.g.phoneBook().map((c: any) => c.id);
  assert.ok(!ids().includes('ph.carmen_arce'), 'not written down: no call');
  assert.ok(ids().includes('ph.cab_dispatch') && ids().includes('ph.bail_bondsman'), 'service numbers');
  assert.ok(!ids().includes('ph.varelas_garage'), "Nick's garage isn't in Teddy's book");
  know(r, 'char.carmen_arce');
  assert.ok(ids().includes('ph.carmen_arce'));
  const rels: any[] = []; r.g.on('relationship', (e: any) => rels.push(e));
  const a = r.g.phoneCall('ph.carmen_arce', 'Just checking in, Ma');
  assert.ok(a.ok); assert.equal(r.g.inv.ensure('char.teddy_arce').money, 490, 'a dime');
  assert.deepEqual(rels.map((e) => [e.b, e.delta]), [['char.carmen_arce', 1]]);
  const again = r.g.phoneCall('ph.carmen_arce', 'Just checking in, Ma');
  assert.equal((again as any).reason, 'cooldown', 'once a day');
  know(r, 'char.tina_mercado');
  assert.ok(r.g.phoneCall('ph.tina_mercado', 'You okay?', { ownPhone: true }).ok);
  assert.equal(r.g.inv.ensure('char.teddy_arce').money, 490, 'free from the desk');
});

test('rules: never while wanted; after 01:00 only service numbers; lead-only calls; shared per-act uses with a relationship cost', () => {
  const r = setup(); know(r, 'char.luis_navarro'); know(r, 'char.delroy_tate');
  r.g.clock.clock.minutes = 2 * 60;
  assert.equal((r.g.phoneCall('ph.luis_navarro', 'Run a plate for me') as any).reason, 'night');
  assert.ok(r.g.phoneCall('ph.cab_dispatch', 'Send a cab').ok, 'the dispatcher answers at 2 A.M.');
  r.g.clock.clock.minutes = 20 * 60;
  const rels: any[] = []; r.g.on('relationship', (e: any) => rels.push(e));
  r.g.notePlate('4K-2231');
  const plate = r.g.phoneCall('ph.luis_navarro', 'Run a plate for me') as any;
  assert.ok(plate.ok); assert.equal(plate.result.plate.plate, '4K-2231');
  assert.deepEqual(rels.at(-1), { a: 'char.teddy_arce', b: 'char.luis_navarro', delta: -1, reason: 'favor' });
  r.g.clock.clock.day++; r.g.setInCage('char.tina_mercado', true);
  const cage = r.g.phoneCall('ph.luis_navarro', "Who's in the cage tonight?") as any;
  assert.deepEqual(cage.result.booked, ['char.tina_mercado']);
  r.g.clock.clock.day++; assert.ok(r.g.phoneCall('ph.luis_navarro', 'Run a plate for me').ok, 'third use');
  r.g.clock.clock.day++; assert.equal((r.g.phoneCall('ph.luis_navarro', "Who's in the cage tonight?") as any).reason, 'uses', '3 an act, shared');
  // Delroy's shift is Teddy's only; Nick can still be picked up
  const nick = setup('char.nick_varelas'); know(nick, 'char.delroy_tate');
  const d = nick.g.phoneBook().find((c: any) => c.id === 'ph.delroy_tate');
  assert.deepEqual(d!.calls.map((c: any) => c.label), ['Pick me up']);
});

test('bail, the office, slips: a mission hook leaves a slip at the desk; calling the desk reads it back', () => {
  const r = setup();
  r.g.setInCage('char.tina_mercado', true); r.g.inv.ensure('char.teddy_arce').money = 10000;
  const rels: any[] = []; r.g.on('relationship', (e: any) => rels.push(e));
  const b = r.g.phoneCall('ph.bail_bondsman', 'Post bail') as any;
  assert.equal(b.result.bailed, 'char.tina_mercado'); assert.equal(r.g.cage.size, 0);
  assert.equal(r.g.inv.ensure('char.teddy_arce').money, 10000 - 10 - 5000, 'a dime and $50');
  assert.equal((r.g.phoneCall('ph.bail_bondsman', 'Post bail') as any).reason, 'nobodyInCage'); assert.equal(r.g.inv.ensure('char.teddy_arce').money, 4990, 'nothing charged');
  assert.deepEqual(rels.at(-1), { a: 'char.teddy_arce', b: 'char.tina_mercado', delta: 2, reason: 'bail' });
  // mission.hack opens: Delroy's slip waits at the Corwin desk
  r.g.storyEvent('missionOpen', 'mission.hack');
  assert.equal(r.g.slips.waiting('char.teddy_arce', 'desk').length, 1);
  const read = r.g.phoneChannel({ ownPhone: true });
  assert.ok(read.ok); assert.match((read as any).slips[0].text, /Delroy Tate came by/);
  assert.equal(r.g.slips.waiting('char.teddy_arce').length, 0, 'read');
  r.g.storyEvent('missionOpen', 'mission.hack'); assert.equal(r.g.slips.waiting('char.teddy_arce').length, 0, 'one slip per hook');
  // saved and restored
  r.g.setInCage('char.carl_mayhew', true); const s = JSON.parse(JSON.stringify(r.g.serialize()));
  const q = setup(); q.g.deserialize(s); assert.ok(q.g.cage.has('char.carl_mayhew')); assert.equal(q.g.slips.slips.length, 1);
});

test('info calls play one line: only lines whose flag holds, shuffle-bag (all before a repeat, never twice running)', () => {
  const r = setup('char.delphine_moore'); know(r, 'char.rita_haines');
  const rita = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/narrative/call_rita.json'), 'utf8'));
  r.g.loadCallScripts([rita]);
  const flags = new Set<string>(); r.g.bindTriggerState({ flag: (f) => flags.has(f) });
  const eligible = rita.lines.filter((l: any) => !l.if).map((l: any) => l.id);
  const seen: string[] = [];
  for (let i = 0; i < eligible.length; i++) {
    r.g.clock.clock.day += 2;
    const c = r.g.phoneCall('ph.rita_haines', "What's the word at the bar?") as any;
    assert.ok(c.ok, `call ${i}: ${c.reason}`); assert.equal(c.result.script, 'dlg.call_rita'); seen.push(c.result.lineId);
    assert.ok(c.result.text.length > 0);
  }
  assert.deepEqual([...seen].sort(), [...eligible].sort(), 'every eligible line once before a repeat, none flag-gated');
  r.g.clock.clock.day += 2; const next = (r.g.phoneCall('ph.rita_haines', "What's the word at the bar?") as any).result.lineId;
  assert.notEqual(next, seen.at(-1), 'not the same line twice running');
});

test("UI's host.phone: view (book, dime, late, channel waiting), call -> {answered, ok, text}, callIn, slips kept; a booth press opens the dial", () => {
  const r = setup(); know(r, 'char.carmen_arce');
  const host = r.g.phoneHost();
  r.g.phoneOpen('booth', 'Broadway & W 31st St');
  let v = host.view();
  assert.equal(v.dime, 10); assert.equal(v.wanted, false); assert.equal(v.late, false);
  assert.equal(v.channel!.id, 'desk');
  const carmen = v.contacts.find((c) => c.id === 'ph.carmen_arce')!;
  assert.deepEqual(carmen.calls.map((c) => [c.label, c.ready, c.cents]), [['Just checking in, Ma', true, 10], ['Need anything?', true, 10]]);
  assert.equal(v.contacts.find((c) => c.id === 'ph.bail_bondsman')!.calls[0].ready, false, 'bail needs someone in the cage');
  const res = host.call('ph.carmen_arce', 'Just checking in, Ma');
  assert.equal(res.ok, true);
  v = host.view(); assert.equal(v.contacts.find((c) => c.id === 'ph.carmen_arce')!.calls[0].note, 'Tomorrow.', 'narrative whyNot: a 1440-min cooldown reads cooldownLong');
  assert.equal(v.contacts.find((c) => c.id === 'ph.bail_bondsman')!.calls[0].note, 'Nobody of yours in the cage tonight.');
  r.g.storyEvent('missionOpen', 'mission.hack');
  assert.equal(host.view().channel!.waiting, 1);
  const got = host.callIn(); assert.equal(got.slips.length, 1); assert.match(got.slips[0].time, /PM|AM/);
  assert.equal(host.slips().length, 1, 'kept for the Pocketbook page');
  r.g.clock.clock.minutes = 2 * 60; assert.equal(host.view().late, true);
});

test('nobody answers, the dime drops back: a ring-out refunds it and clinks (notice coinReturn); an answer keeps it', () => {
  const r = setup(); know(r, 'char.carl_mayhew'); know(r, 'char.carmen_arce');
  const clinks: any[] = []; r.g.on('notice', (e: any) => { if (e.kind === 'coinReturn') clinks.push(e); });
  r.g.phoneOpen('booth');
  const res = r.g.phoneHost().call('ph.carl_mayhew', 'Ask for Sgt. Mayhew');
  assert.equal(res.answered, false); assert.equal(r.g.inv.ensure('char.teddy_arce').money, 500, 'dime back');
  assert.equal(clinks.length, 1);
  r.g.phoneHost().call('ph.carmen_arce', 'Just checking in, Ma');
  assert.equal(r.g.inv.ensure('char.teddy_arce').money, 490, 'answered: the dime stays in');
  r.g.clock.clock.minutes = 3 * 60; know(r, 'char.tina_mercado');
  assert.equal(r.g.phoneHost().call('ph.tina_mercado', 'You okay?').answered, false);
  assert.equal(r.g.inv.ensure('char.teddy_arce').money, 490, 'a late ring-out never takes it'); assert.equal(clinks.length, 2);
});

test("whyNot (narrative 50e1cba2): cooldown splits at 720 min; empty text hides the call; fallbacks without the block", async () => {
  const { whyNotText } = await import('../meta/phoneDirectory');
  const c = { whyNot: { cooldownShort: 'Give it an hour.', cooldownLong: 'Tomorrow.', notInBook: '' } };
  assert.equal(whyNotText(c, 'cooldown', 60), 'Give it an hour.');
  assert.equal(whyNotText(c, 'cooldown', 720), 'Tomorrow.');
  assert.equal(whyNotText(c, 'notInBook'), '');
  assert.equal(whyNotText({}, 'night'), "Too late. Nobody's up.");
  assert.equal(whyNotText({}, 'uses'), 'Luis has done enough for now.');
});

test('book names (UI: Carl showed as char.carl_mayhew): cast name without rank or nickname, capitalised service names, never a raw id', async () => {
  const { bookName } = await import('../meta/phoneDirectory');
  assert.equal(bookName('Sgt. Carl Mayhew'), 'Carl Mayhew');
  assert.equal(bookName('Teodoro “Teddy” Arce'), 'Teodoro Arce');
  assert.equal(bookName('radio cab dispatcher'), 'Radio cab dispatcher');
  assert.equal(bookName('Sol Weintraub, Bail Bonds'), 'Sol Weintraub, Bail Bonds');
  assert.equal(bookName('char.carl_mayhew'), 'Carl Mayhew');
  assert.equal(bookName('Mr. Lefkowitz'), 'Mr. Lefkowitz', 'a lone surname keeps its Mr.');
});
