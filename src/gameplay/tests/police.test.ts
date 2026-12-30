import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { match, describeText, observe } from '../police/description';
import { Rng } from '../core/rng';
import { STOP_MATCH, expectedBribe } from '../police/police';

/** Teddy fires a revolver on an empty street with one witness and one call box. */
function shooting(seed?: { nerve?: number }) {
  const r = rig();
  r.g.addProp('box1', 'call_box', 40, 0, -10);
  r.sim.add('w1', 8, 0, { yaw: Math.atan2(8, 0), nerve: seed?.nerve ?? 0.8 }); // facing the player
  r.g.equip('weapon.service');
  r.g.setAiming(true); r.g.setFiring(true);
  r.step(0.1);
  r.g.setFiring(false); r.g.setAiming(false); r.g.holster(); // gun put away (a visible gun gets you stopped on sight)
  return r;
}

test('witness → call box → report → precinct response (the whole chain, headless)', () => {
  const r = shooting();
  assert.ok(r.has('crimeWitnessed'), 'the shot was witnessed');
  const tHead = r.until(() => r.has('witness', 'heading'), 10);
  assert.ok(tHead >= 0, 'witness heads for a reporting point');
  const head = r.events.find((x) => x.type === 'witness' && x.e.kind === 'heading')!.e;
  assert.equal(head.id, 'box1'); assert.equal(head.to, 'callbox');
  assert.ok(r.until(() => r.has('witness', 'calling'), 30) >= 0, 'reaches the box and calls');
  assert.ok(r.until(() => r.has('reportFiled'), 15) >= 0, 'report filed after the call');
  const rep = r.g.police.reports[0];
  assert.equal(rep.precinct, 'pct.gramercy');
  assert.ok(rep.severity >= 3, 'shots fired is tier 3');
  assert.ok(/service|white|brown|male/.test(describeText(r.g.policeSys.reports[0].description)), describeText(r.g.policeSys.reports[0].description));
  assert.ok(r.has('radio'));
  // response arrives in stages
  assert.ok(r.until(() => r.has('police', 'dispatched'), 60) >= 0, 'a unit is dispatched');
  // standing in the same clothes where the report says: a unit comes, recognises and stops him
  assert.ok(r.until(() => r.has('police', 'stop'), 240) >= 0, 'a unit stops the player');
});

test('bribes: accepted by a bent cop (report cleared), refused when too small, insulting to an honest one', () => {
  const r = shooting();
  r.until(() => r.has('police', 'stop'), 400);
  const enc = r.g.hud()!.encounter!;
  assert.ok(enc, 'in an encounter');
  const u = r.g.policeSys.units.get(enc.unit)!;
  const money0 = r.g.inv.ensure('char.teddy_arce').money;
  // refused: corrupt but a lowball (money untouched)
  u.corrupt = 0.9;
  const heat = r.g.policeSys.reports[0].heat;
  assert.equal(r.g.police.bribe(u.id, Math.floor(expectedBribe(heat) * 0.3)), 'refused');
  assert.equal(r.g.inv.ensure('char.teddy_arce').money, money0);
  // accepted: enough cash, a bent cop (force the roll by giving him every reason)
  r.g.inv.addMoney('char.teddy_arce', 30000);
  u.corrupt = 1; r.g.policeSys.setPayoff('pct.gramercy', 1);
  const offer = Math.round(expectedBribe(heat) * 1.4);
  const res = r.g.police.bribe(u.id, offer);
  assert.equal(res, 'accepted');
  assert.equal(r.g.inv.ensure('char.teddy_arce').money, money0 + 30000 - offer);
  assert.equal(r.g.police.reports.length, 0, 'report cleared');
  assert.equal(u.state, 'leave');

  // honest cop: insulted, and the report gets worse
  const r2 = shooting();
  r2.until(() => r2.has('police', 'stop'), 400);
  const u2 = r2.g.policeSys.units.get(r2.g.hud()!.encounter!.unit)!;
  u2.corrupt = 0;
  const h0 = r2.g.policeSys.reports[0].heat;
  assert.equal(r2.g.police.bribe(u2.id, 50000), 'insulted');
  assert.ok(r2.g.policeSys.reports[0].heat > h0);
  assert.equal(u2.state, 'pursuit');
});

test('breaking the description: change clothes and the stop never comes', () => {
  const r = shooting();
  r.until(() => r.has('reportFiled'), 60);
  const desc = r.g.policeSys.reports[0].description;
  const before = match(desc, r.g.appearance());
  assert.ok(before >= STOP_MATCH, `fits before: ${before}`);
  r.g.setContext({ atHome: true });
  assert.ok(r.g.changeOutfit('outfit.teddy_jacket'));
  r.g.setContext({ atHome: false });
  const after = match(desc, r.g.appearance());
  assert.ok(after < STOP_MATCH, `no longer fits: ${after}`);
  r.step(200);
  assert.ok(!r.has('police', 'stop'), 'units search but never stop him');
  assert.ok(r.has('police', 'dispatched'));
});

test('changing outfit only works at home (or straight out of the store)', () => {
  const r = rig();
  assert.ok(!r.g.changeOutfit('outfit.teddy_jacket'));
  assert.ok(r.g.changeOutfit('outfit.teddy_jacket', true));
});

test('reports decay and clear; a precinct on the pad forgets faster and escalates less', () => {
  const timeToClear = (payoff: number) => {
    const r = shooting();
    r.g.policeSys.setPayoff('pct.gramercy', payoff);
    r.until(() => r.has('reportFiled'), 60);
    r.pos[0] = 3000; r.pos[2] = 3000; r.g.setContext({ indoors: true }); // gone, hiding indoors
    return r.until(() => r.g.police.reports.length === 0, 2000, 0.25);
  };
  const t0 = timeToClear(0), t1 = timeToClear(1);
  assert.ok(t0 > 0 && t1 > 0, `both clear (${t0}, ${t1})`);
  assert.ok(t1 < t0 * 0.6, `payoff clears faster: ${t1} vs ${t0}`);
  const r = shooting(); r.g.policeSys.setPayoff('pct.gramercy', 1); r.until(() => r.has('reportFiled'), 60);
  assert.ok(r.g.police.reports[0].tier < 3, 'a paid house sends less');
});

test('a broken call box sends the witness to a payphone; intimidating a timid witness silences them', () => {
  const r = rig();
  r.g.addProp('box1', 'call_box', 30, 0, 0);
  r.g.addProp('booth1', 'phone_booth', -30, 0, 0);
  r.sim.add('w1', 8, 0, { yaw: Math.atan2(8, 0), nerve: 0.9 });
  r.g.equip('weapon.service'); r.g.setAiming(true); r.g.setFiring(true); r.step(0.1); r.g.setFiring(false);
  r.until(() => r.has('witness', 'heading'), 10);
  r.g.props.damage('box1', 999, 'bullet', 'player');
  assert.ok(r.has('propBroken'));
  const last = [...r.events].reverse().find((x) => x.type === 'witness' && x.e.kind === 'heading')!.e;
  assert.equal(last.id, 'booth1', 'rerouted to the payphone');
  assert.ok(r.until(() => r.has('reportFiled'), 90) >= 0, 'still reports, slower');

  const q = rig();
  q.g.addProp('box1', 'call_box', 40, 0, 0);
  q.sim.add('w1', 5, 0, { yaw: Math.atan2(5, 0), nerve: 0.05 });
  q.g.setContext({ atHome: true }); q.g.changeOutfit('outfit.teddy_jacket'); q.g.setContext({ atHome: false }); // a jacket hides a holstered revolver
  q.g.equip('weapon.service'); q.g.setAiming(true); q.g.setFiring(true); q.step(0.1); q.g.setFiring(false); q.g.setAiming(false); q.g.holster(); // gun put away: no ongoing menacing
  q.step(0.4);
  let res = 'none'; for (let i = 0; i < 4 && res !== 'silenced'; i++) res = q.g.intimidate('w1');
  assert.equal(res, 'silenced');
  q.step(60);
  assert.ok(!q.has('reportFiled'), 'no report');
});

test('no witnesses, no crime', () => {
  const r = rig();
  r.g.equip('weapon.service'); r.g.setAiming(true); r.g.setFiring(true); r.step(0.1);
  r.step(30);
  assert.ok(!r.has('crimeWitnessed') && r.g.police.reports.length === 0);
});

test('arrest: comply → precinct, illicit items confiscated, fine; lawyer gets them back (Nick)', () => {
  const r = shooting();
  r.until(() => r.has('police', 'stop'), 400);
  r.g.surrender(true);
  assert.ok(r.until(() => r.has('arrested'), 30) >= 0);
  const a = r.events.find((x) => x.type === 'arrested')!.e;
  assert.ok(a.confiscated.some((i: any) => i.id === 'item.service'));
  assert.ok(!r.g.inv.has('char.teddy_arce', 'item.service'));
  assert.ok(r.g.inv.has('char.teddy_arce', 'item.key_corwin'), 'legal things stay');
  assert.ok(!r.g.outcomes.lawyer('char.teddy_arce', a.precinct), 'Teddy has no lawyer yet');
  r.g.setFlags(['flag.has_lawyer']); r.g.inv.addMoney('char.teddy_arce', 10000);
  assert.ok(r.g.outcomes.lawyer('char.teddy_arce', a.precinct));
  assert.ok(r.g.inv.has('char.teddy_arce', 'item.service'));
});

test('a cop who sees it happen gives chase at once', () => {
  const r = rig();
  r.g.registerPolice('foot', 'pct.gramercy', 0, -15, { corrupt: 0 });
  r.g.policeSys.units.forEach((u) => (u.yaw = 0)); // facing -z… away
  for (const u of r.g.policeSys.units.values()) u.yaw = Math.PI; // facing +z, toward the player
  r.g.equip('weapon.service'); r.g.setAiming(true); r.g.setFiring(true); r.step(0.1);
  assert.ok(r.has('police', 'pursuit'));
});

test('five witnesses to one gunshot make one shots-fired, not five', () => {
  const r = rig();
  r.g.addProp('box1', 'call_box', 30, 0, -10);
  for (let i = 0; i < 5; i++) r.sim.add(`w${i}`, 6 + i, 2, { yaw: Math.atan2(6 + i, 2), nerve: 0.95 });
  r.g.equip('weapon.service'); r.g.setAiming(true); r.g.setFiring(true); r.step(0.05); r.g.setFiring(false); r.g.setAiming(false); r.g.holster();
  r.g.setContext({ atHome: true }); r.g.changeOutfit('outfit.teddy_jacket'); r.g.setContext({ atHome: false });
  r.until(() => r.g.policeSys.reports.length > 0 && r.g.policeSys.reports[0].sources >= 3, 120);
  const rep = r.g.policeSys.reports[0];
  assert.ok(rep.sources >= 3, `several accounts (${rep.sources})`);
  assert.equal(rep.kinds.filter((k) => k === 'shots_fired').length, 1, rep.kinds.join(','));
  assert.ok(rep.heat < 3.6, `heat ${rep.heat}`);
});

test('after an accepted bribe nobody else on that report keeps coming', () => {
  const r = rig();
  r.g.addProp('box1', 'call_box', 30, 0, -10);
  r.sim.add('w1', 8, 0, { yaw: Math.atan2(8, 0), nerve: 0.95 });
  r.g.equip('weapon.service'); r.g.setAiming(true); r.g.setFiring(true); r.step(0.05); r.g.setFiring(false); r.g.setAiming(false); r.g.holster();
  r.until(() => r.has('police', 'stop'), 400);
  const id = r.g.hud()!.encounter!.unit;
  r.g.policeSys.units.get(id)!.corrupt = 1; r.g.policeSys.setPayoff('pct.gramercy', 1); r.g.inv.addMoney('char.teddy_arce', 50000);
  assert.equal(r.g.police.bribe(id, 20000), 'accepted');
  // then a jacket over the holstered revolver: in shirtsleeves it would keep showing (menacing)
  r.g.inv.ensure('char.teddy_arce').wearing = 'outfit.teddy_jacket';
  r.step(90);
  assert.ok(!r.has('police', 'stop') || r.events.filter((e) => e.type === 'police' && e.e.kind === 'stop').every((e) => e.t <= r.events.find((x) => x.type === 'police' && x.e.kind === 'bribe')!.t), 'no new stop after the bribe');
  assert.ok(r.g.heatClear(), 'clear');
});

test('severity: repeats of one kind barely add; distinct kinds add more', async () => {
  const { reportSeverity } = await import('../police/crime');
  assert.ok(reportSeverity(['weapon_seen', 'weapon_seen', 'weapon_seen', 'weapon_seen', 'weapon_seen', 'weapon_seen']) < 1.3);
  assert.ok(reportSeverity(['shots_fired', 'menacing']) > reportSeverity(['shots_fired', 'shots_fired']));
});

test('interiors: a searching cop checks the diner you ducked into; a hiding spot keeps you out of it', () => {
  const run = (hiding: boolean) => {
    const r = shooting();
    r.until(() => r.has('police', 'dispatched'), 120);
    r.g.setContext({ indoors: true, indoorsPublic: true, hiding });
    r.until(() => r.has('police', 'stop'), 300);
    return r;
  };
  const a = run(false), b = run(true);
  assert.ok(a.has('police', 'checkInterior') && a.has('police', 'stop'), 'found in the diner');
  assert.ok(!b.has('police', 'stop'), 'not found in the hiding spot');
});

test('the officer comes in: by the street door, a look round, up to him; a man in other clothes he does not know, and he goes out again', () => {
  const visit = (changed: boolean) => {
    const r = shooting(); r.until(() => r.has('police', 'dispatched'), 120); const p = r.g.suspect()!.pos, key = 'interior.lobby', room = { key, y: p[1], door: [p[0] + 9, p[2]] as [number, number], in: [p[0] + 7.4, p[2]] as [number, number], middle: [p[0] + 5, p[2]] as [number, number] };
    r.g.publicRoom = room; r.g.setContext({ indoors: true, indoorsPublic: true }); if (changed) { const s = r.g.suspect.bind(r.g); r.g.suspect = () => { const q = s(); return q && { ...q, appearance: { ...q.appearance, sex: 'female', subject: 'female, sixties, heavy', look: { ...q.appearance.look, words: ['white print dress'], pieces: [] } } as never }; }; }
    const legs = new Set<number>(); let nearest = 99, stopped = false, out = false; r.g.on('police', (e: { kind: string }) => { if (e.kind === 'stop') stopped = true; });
    r.until(() => { for (const u of r.g.policeSys.units.values()) { if (u.inside) { legs.add(u.inside.leg); if (u.inside.leg > 0) nearest = Math.min(nearest, Math.hypot(u.x - p[0], u.z - p[2])); } else if (legs.has(4)) out = true; } return stopped || out; }, 400); return { legs, nearest, stopped, out };
  };
  const him = visit(false); assert.ok(him.legs.has(1) && him.stopped, `in by the door and up to him: legs ${[...him.legs]}, ${him.stopped}`);
  const other = visit(true); assert.ok(!other.stopped && other.out, `looked about and left: legs ${[...other.legs]}`); assert.ok(other.nearest < 6);
});

// ---- the subway in a chase (sim's subway layer: stations + timetable)
test('subway: seen going underground, cars race the train to the next stops; get off there and they are waiting, ride past and you are clear', () => {
  const r = rig();
  // the Eighth Avenue line, a stop every ~300 m along z (uptown is -z)
  const st = (id: string, z: number) => ({ id, name: id, line: 'eighth', x: 0, z, entrances: [{ x: 6, z }] });
  const stations = [st('s23', 0), st('s34', -300), st('s42', -600), st('s50', -900), st('s14', 300)];
  r.g.bindSubway({ subwayStations: () => stations, nextTrains: () => [{ line: 'eighth', dir: 'uptown', inSec: 60 }, { line: 'eighth', dir: 'downtown', inSec: 120 }] });
  const sent: any[] = []; r.g.on('police', (e: any) => { if (e.kind === 'subwayStakeout') sent.push(e); });
  // a shooting called in, and two radio cars nearby
  r.g.policeSys.file({ witness: 'w', perp: 'player', kinds: ['shooting'], desc: { clothes: [] }, lastKnown: [0, 0], crimeAt: [0, 0], via: 'callbox', time: 0 } as any);
  const a = r.g.registerPolice('radio_car', 'pct.gramercy', 40, -250, { corrupt: 0 });
  const b = r.g.registerPolice('radio_car', 'pct.gramercy', -6000, 0, { corrupt: 0 }); // 6 km out: can't beat any train
  // unseen: no stakeout
  r.g.enterSubway(); assert.equal(sent.length, 0); assert.equal(r.g.subwayEntry?.seen, false);
  r.g.setContext({ subway: false });
  // seen: a unit in pursuit sees him go down the stairs
  a.state = 'pursuit'; a.lostFor = 0;
  a.ownDesc = observe(r.g.appearance(), 1, new Rng(1)); // he had a good look on the street
  r.g.enterSubway();
  assert.ok(r.g.subwayEntry?.seen);
  assert.ok(sent.some((e) => e.unit === a.id && (e.station === 's34' || e.station === 's42')), `nearby car staked out an uptown stop: ${JSON.stringify(sent)}`);
  assert.ok(!sent.some((e) => e.unit === b.id), 'a car that cannot beat the train is not sent');
  assert.ok(r.events.some((e) => e.type === 'radio' && /subway at s23/.test(e.e.text)));
  const watched = sent.find((e) => e.unit === a.id).station;
  assert.equal(a.state, 'enroute');
  // ride to a stop nobody is watching: contact broken
  r.g.rideSubwayTo(0, -900);
  assert.notEqual(a.state, 'pursuit');
  assert.ok(r.g.subwayEntry!.staked.includes(a.id) && watched, 'the staked car is still watching its stop');
  // the stakeout carries the chaser's own description
  assert.ok(match(r.g.policeSys.reportFor('player')!.description, r.g.appearance()) > 0.6);
  // ...and coming up the stairs at the watched stop: he's waiting with the description
  const w = stations.find((s) => s.id === watched)!;
  r.g.setContext({ subway: false });
  r.pos[0] = w.entrances[0].x + 3; r.pos[2] = w.z;
  let seenAgain = false; r.g.on('police', (e: any) => { if (e.kind === 'spotted' || e.kind === 'stop' || e.kind === 'pursuit') seenAgain = true; });
  r.step(60, 1 / 10, () => {});
  assert.ok(seenAgain, `met at ${watched}: ${a.state} at ${a.x.toFixed(0)},${a.z.toFixed(0)}`);
});

test('subway stakeout uses the sim timetable: line order, trainTravel deadlines, one complex once, the entrance the car reaches first', () => {
  const r = rig();
  const st = (id: string, order: number, z: number, complex?: string, line = 'sixth') => ({ id, name: id, line, x: 0, z, order, complex, entrances: [{ x: 40, z }, { x: -40, z }] });
  // order, not z, decides which way is uptown (this line bends)
  const stations = [st('s23', 1, 0), st('hsq6', 2, 60, 'herald_sq'), st('s42', 3, -500), st('hsqB', 2, 60, 'herald_sq', 'broadway')];
  r.g.bindSubway({ subwayStations: () => stations, nextTrains: () => [{ line: 'sixth', dir: 'uptown', inSec: 30 }], trainTravel: (_a, b) => (b === 'hsq6' ? { dir: 'uptown', sec: 92 } : { dir: 'uptown', sec: 200 }) });
  r.g.policeSys.file({ witness: 'w', perp: 'player', kinds: ['shooting'], desc: { clothes: [] }, lastKnown: [0, 0], crimeAt: [0, 0], via: 'callbox', time: 0 } as any);
  const near = r.g.registerPolice('radio_car', 'pct.gramercy', 30, 200, { corrupt: 0 });
  const far = r.g.registerPolice('radio_car', 'pct.gramercy', 1200, 200, { corrupt: 0 });
  near.state = 'pursuit'; near.lostFor = 0;
  const sent: any[] = []; r.g.on('police', (e: any) => { if (e.kind === 'subwayStakeout') sent.push(e); });
  r.g.enterSubway();
  const hsq = sent.find((e) => e.station === 'hsq6');
  assert.ok(hsq && hsq.trainEta === 30 + 25 + 92, `deadline = wait + dwell + run: ${JSON.stringify(sent)}`);
  assert.equal(near.searchPts[0][0], 40, 'the near car takes the entrance on its side of the street');
  assert.ok(!sent.some((e) => e.station === 'hsqB'), 'the complex is staked once');
  assert.ok(!sent.some((e) => e.unit === far.id && e.station === 'hsq6'), 'a car that cannot beat the train is not sent there');
});

test('a stop over a brawl leaves the revolver on the hip, one over a shooting brings it out', () => {
  for (const [kind, out] of [['assault', false], ['homicide', true]] as const) {
    const r = rig(), P = r.g.policeSys, s = r.g.suspect()!;
    const rep = P.file({ witness: 'w', perp: s.id, kinds: [kind], desc: observe(s.appearance, 0.95, new Rng(1)), lastKnown: [0, 0], crimeAt: [0, 0], via: 'callbox', time: 0 } as never);
    assert.equal(P.gunsOut({ report: rep.id }), out, kind);
  }
  assert.equal(rig().g.policeSys.gunsOut({ report: null }), false);
});

test('stopped with money on him: he can pay, or hold the button and give himself up', () => {
  const r = shooting(); r.until(() => r.has('police', 'stop'), 400); assert.ok(r.until(() => r.g.contextAction()?.kind === 'surrender', 40) >= 0, 'offered while they walk up to him'); assert.ok(r.until(() => r.g.contextAction()?.kind === 'payOff', 40) >= 0); const a = r.g.contextAction()!;
  assert.equal(a.kind, 'payOff'); assert.equal(a.alt?.kind, 'surrender'); assert.equal(a.alt?.label, 'Hands up'); assert.equal(r.g.nearestInteractable()?.alt?.label, 'Hands up');
  r.g.doAltContextAction(); assert.equal(r.g.suspect()!.surrendered, true); r.g.setContext({ speed: 1.4 }); assert.equal(r.g.suspect()!.surrendered, false, 'he walks off'); r.g.setContext({ speed: 0 }); r.g.surrender(true); assert.ok(r.until(() => r.has('police', 'arrested') || r.has('arrested'), 20) >= 0, 'and they take him in');
});

test('between two jobs a small case is laid aside, not a grave one and not one with an officer before him', () => {
  const at = (heat: number, seen = false) => { const r = rig(), P = r.g.policeSys, s = r.g.suspect()!, rep = P.file({ witness: 'w', perp: s.id, kinds: ['assault'], desc: observe(s.appearance, 0.95, new Rng(1)), lastKnown: [0, 0], crimeAt: [0, 0], via: 'callbox', time: 0 } as never); rep.heat = heat;
    if (seen) { const u = r.g.registerPolice('foot', rep.precinct, 4, 0, {} as never); u.report = rep.id; u.state = 'approach'; u.lostFor = 0; rep.units.push(u.id); } P.settle(s.id); return P.reports.length; };
  assert.equal(at(1), 0); assert.equal(at(3.4), 1); assert.equal(at(1, true), 1);
});
