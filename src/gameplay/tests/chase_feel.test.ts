import { test } from 'node:test';
import assert from 'node:assert/strict';
import { needs, hideFactor, roadblockLayout, searchRadius, TIER_NAMES, TIER_DECAY } from '../police/police';
import { escapeRun, BAND, STARTS, TACTIC_BAND } from '../../../tools/gameplay/escapeSim';
import { rig } from './harness';

test('1974 escalation: beat cop, radio car, sector cars, roadblocks, the surge; never a helicopter', () => {
  assert.deepEqual(needs(1), { foot: 1 });
  assert.deepEqual(needs(2), { foot: 1, radio_car: 1 });
  assert.deepEqual(needs(3), { foot: 1, radio_car: 1, sector_car: 2 });
  assert.deepEqual(needs(4), { foot: 1, radio_car: 1, sector_car: 2, plainclothes: 1, roadblock: 2 });
  assert.deepEqual(needs(5), { foot: 1, radio_car: 1, sector_car: 4, plainclothes: 1, roadblock: 3 });
  for (let t = 0; t <= 5; t++) assert.ok(!Object.keys(needs(t)).some((k) => /heli|air/.test(k)));
  assert.equal(TIER_NAMES.length, 6); assert.ok(!TIER_NAMES.some((n) => /heli/.test(n)));
  assert.ok(TIER_DECAY[5] < TIER_DECAY[4] && TIER_DECAY[4] < TIER_DECAY[3], 'roadblocks and the surge hold on longer');
});

test('hiding: subway > a bar > an alley > the street, and the surge canvasses (hiding keeps less of its edge at tiers 4-5)', () => {
  const at = (o: object, t: number) => hideFactor({ subway: false, indoors: false, ...o }, t);
  assert.deepEqual([at({ subway: true }, 2), at({ indoors: true }, 2), at({ alley: true }, 2), at({}, 2)], [3, 2, 1.5, 1]);
  assert.equal(at({ subway: true }, 4), 2.5); assert.ok(Math.abs(at({ subway: true }, 5) - 2.2) < 1e-9);
  assert.ok(Math.abs(at({ indoors: true }, 5) - 1.6) < 1e-9); assert.equal(at({}, 5), 1);
});

test('a roadblock: two cruisers in a V across the middle, sawhorses to each kerb, one 1.2 m walk gap', () => {
  const L = roadblockLayout(100, 50, 0, 16); // yaw 0 faces -z; across the street is x
  assert.equal(L.cruisers.length, 2);
  assert.ok(L.cruisers.every((c) => Math.abs(c.x - 100) < 3.5 && c.z > 50), 'the cars sit just behind the line');
  assert.ok(L.sawhorses.length >= 2 && L.sawhorses.every((s) => s.z < 50), 'the sawhorses stand in front');
  const xs = L.sawhorses.map((s) => s.x - 100), SAW = 2.4;
  assert.ok(Math.abs(Math.min(...xs) - SAW / 2 - -8) < 1e-6, 'the left run reaches the kerb');
  assert.ok(Math.abs(Math.max(...xs) + SAW / 2 - (8 - 1.2)) < 1e-6, 'the right run stops 1.2 m short: the walk gap');
  assert.ok(xs.every((x) => Math.abs(x) + SAW / 2 > 5.1 - 1e-6), 'no sawhorse under a car');
  // turned 90 degrees the layout turns with it
  const R = roadblockLayout(0, 0, Math.PI / 2, 16);
  assert.ok(R.sawhorses.every((s) => s.x <= -1.5 + 1e-6 && s.x >= -2.1 - 1e-6), 'facing -x, the sawhorses stand 1.5-2.1 m ahead');
});

test('searchView: the ghost, a search circle that widens, sight cones, and a cooling estimate that hiding and new clothes shorten', () => {
  const r = rig(); const ps = r.g.policeSys;
  assert.equal(r.g.searchView().phase, 'none');
  // a beat cop 20 m up the street sees it; then he's lost him (taken off the board) and the report cools on its own
  const cop = r.g.registerPolice('foot', ps.precinctAt(0, 0).id, 0, -20, { corrupt: 0 }); cop.yaw = Math.PI;
  r.g.crime('assault', { visible: true }); r.until(() => ps.reports.some((x) => x.perp === 'player'), 20);
  const rep = ps.reports.find((x) => x.perp === 'player')!; assert.ok(rep);
  for (const id of [...ps.units.keys()]) ps.units.delete(id);
  rep.pending.length = 0;
  rep.heat = 2.3;
  const v = r.g.searchView();
  assert.ok(['lost', 'searching', 'cooling'].includes(v.phase), v.phase);
  assert.equal(v.tier, 2); assert.equal(v.tierName, 'radio cars');
  assert.ok(v.ghost && Math.abs(v.ghost.x - rep.lastKnown[0]) < 1e-9);
  assert.equal(v.radius, searchRadius(rep.sinceSighting));
  assert.ok(v.coolingS! > 60 && v.coolingS! < 300, `cooling ${v.coolingS}`);
  rep.sinceSighting = 80; assert.ok(r.g.searchView().radius > v.radius, 'the circle widens the longer he is unseen');
  rep.sinceSighting = 0;
  r.g.setContext({ indoors: true }); const inside = r.g.searchView().coolingS!; r.g.setContext({ indoors: false });
  r.g.setContext({ subway: true }); const under = r.g.searchView().coolingS!; r.g.setContext({ subway: false });
  r.g.setContext({ alley: true }); const alley = r.g.searchView().coolingS!; r.g.setContext({ alley: false });
  assert.ok(under < inside && inside < alley && alley < v.coolingS!, `subway ${under} < bar ${inside} < alley ${alley} < street ${v.coolingS}`);
  r.g.inv.ensure('char.teddy_arce').outfits.add('outfit.leisure_blue'); r.g.changeOutfit('outfit.leisure_blue', true);
  assert.ok(r.g.searchView().coolingS! < v.coolingS!, 'the description on the air no longer fits');
  // cones: a beat cop on his post is drawn (not looking); one on the report is looking
  r.g.registerPolice('foot', rep.precinct!, 40, 40, { corrupt: 0 });
  const cones = r.g.searchView().cones; assert.ok(cones.length >= 1 && cones.every((c) => c.range > 0 && c.fov > 0));
});

test('a cop who turns suspicious and loses sight of him cools off (no longer stuck suspicious forever)', () => {
  const r = rig(); const ps = r.g.policeSys;
  const u = r.g.registerPolice('foot', ps.precinctAt(0, 0).id, 200, 200, { corrupt: 0 });
  (ps as any).setState(u, 'suspicious'); u.recog = 0.8;
  r.step(2.5);
  assert.notEqual(u.state, 'suspicious');
});

// (level 3 was here too, and running got him away; since 25 Dec he rarely does: tests/footEscape.test.ts, on the real streets)
test('escape bench slice: on foot at level 1, running lands in the band, ducking into a bar beats it', () => {
  for (const level of [1]) {
    const ran = escapeRun(level, STARTS[0], 'run', 1974), hid = escapeRun(level, STARTS[0], 'hide', 1974);
    assert.equal(ran.result, 'escaped'); assert.equal(hid.result, 'escaped');
    assert.ok(ran.t >= BAND[level][0] && ran.t <= BAND[level][1], `L${level} run ${ran.t} s in ${BAND[level]}`);
    assert.ok(hid.t <= ran.t * TACTIC_BAND[1] && hid.t >= ran.t * TACTIC_BAND[0], `L${level} hide ${hid.t} s vs run ${ran.t} s`);
  }
});

test('run down: a cop on foot reaches a man who is only jogging and tackles him; a sprint still slips him; resisting is one charge', () => {
  const setup = () => {
    const r = rig(); const ps = r.g.policeSys;
    const cop = r.g.registerPolice('foot', ps.precinctAt(0, 0).id, 0, -20, { corrupt: 0 }); cop.yaw = Math.PI;
    r.g.crime('assault', { visible: true }); r.until(() => cop.state === 'pursuit' || cop.state === 'combat' || cop.state === 'approach', 20);
    return { r, ps, cop };
  };
  const a = setup(); (a.ps as any).setState(a.cop, 'pursuit');
  a.cop.x = 0; a.cop.z = -1.2; a.r.g.setContext({ speed: 3.2, sprinting: false });
  a.r.step(0.6);
  assert.ok(a.r.has('arrested'), 'jogging at 3.2 m/s with a cop at his shoulder: tackled');
  const b = setup(); (b.ps as any).setState(b.cop, 'pursuit');
  b.cop.x = 0; b.cop.z = -1.2; b.r.g.setContext({ speed: 5, sprinting: true });
  b.r.step(0.3, 1 / 30, () => { b.r.pos[2] += 5 / 30; });
  assert.ok(!b.r.has('arrested'), 'a full sprint slips him');
  // bolting from a stop twice is still one 'resisting' on the sheet
  const rep = b.ps.reportFor('player')!; const h = rep.heat;
  for (let i = 0; i < 2; i++) { (b.ps as any).setState(b.cop, 'encounter'); b.cop.x = b.r.pos[0]; b.cop.z = b.r.pos[2] - 12; b.r.step(0.6); }
  assert.equal(rep.kinds.filter((k) => k === 'resisting').length, 1); assert.ok(rep.heat <= h + 0.8 + 1e-9);
});

test('regression (L5 subway cap): a visible gun underground is not "seen"; a cop already on him moves in instead of re-filing every tick', () => {
  const r = rig(); const ps = r.g.policeSys; const lead = 'char.teddy_arce';
  r.g.giveItem(lead, 'weapon.service', 1); r.g.setContext({ tempF: 84 }); // shirt-sleeves: the revolver shows
  const cop = r.g.registerPolice('foot', ps.precinctAt(0, 0).id, 0, -15, { corrupt: 0 }); cop.yaw = Math.PI;
  r.g.crime('assault', { visible: true }); r.until(() => ps.reportFor('player') !== null, 10);
  const rep = ps.reportFor('player')!; assert.ok(rep);
  // he's lost him and is searching; the suspect goes down the subway stairs right in front of him
  (ps as any).setState(cop, 'search'); cop.searchPts = [[0, -15]]; cop.yaw = Math.PI;
  let filed = 0; ps.on('reportFiled', () => { filed++; });
  r.g.setContext({ subway: true }); rep.sinceSighting = 40; r.step(3);
  assert.equal(filed, 0, `underground: nobody saw the gun (${filed} reports filed)`);
  assert.ok(rep.sinceSighting > 40, 'and the sheet keeps ageing');
  r.g.setContext({ subway: false }); (ps as any).setState(cop, 'search'); r.step(3);
  assert.equal(filed, 0, `back on the street, the searching cop moves in on the man he's after; he doesn't file again (${filed})`);
  assert.ok(rep.kinds.filter((k) => k === 'menacing').length <= 1, rep.kinds.join(','));
});

test('regression (first-hour bot: a new game started wanted): a gun put away is neither seen nor a drawn gun', () => {
  const r = rig(); const lead = 'char.teddy_arce';
  r.g.giveItem(lead, 'weapon.service', 1); r.g.setContext({ tempF: 84 }); // shirt-sleeves: tucked away under them
  assert.deepEqual(r.g.concealment()!.visible, []); r.sim.add('looker', 3, 0, { nerve: 0.9 }); let seen = 0; r.g.on('crimeWitnessed', (e: any) => { if (JSON.stringify(e).includes('weapon_seen')) seen++; }); r.step(12); assert.equal(seen, 0, 'nobody calls the police for it');
  assert.equal(r.g.suspect()!.weaponDrawn, false, 'on his belt, not in his hand');
  const cop = r.g.registerPolice('foot', r.g.policeSys.precinctAt(0, 0).id, 0, -12, { corrupt: 0 }); cop.yaw = Math.PI;
  let menacing = 0; r.g.policeSys.on('reportFiled', (e: any) => { if (e.report.kinds.includes('menacing')) menacing++; });
  r.step(3); assert.equal(menacing, 0, 'a cop in sight does not file "menacing" over a holstered gun');
  r.g.equip('weapon.service'); assert.equal(r.g.suspect()!.weaponDrawn, true, 'in his hand it is drawn');
});
