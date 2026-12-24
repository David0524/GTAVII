import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

function guard(atZ = -6, yaw = 0) {
  const r = rig();
  r.g.spawnCombatant({ id: 'g', faction: 'hood', squad: 's', pos: [0, 0, atZ], yaw, weapon: 'weapon.pistol' });
  return r;
}

test('stealth: a guard looking away does not notice a sneaking player; a sprinting one is heard', () => {
  const r = guard(-6, 0); // the guard faces -z, away from the player at the origin
  r.g.setContext({ crouch: true, speed: 1 });
  r.step(5);
  assert.equal(r.g.ai.agents.get('g')!.state, 'idle', 'unaware');
  r.g.setContext({ crouch: false, speed: 6, sprinting: true });
  r.step(1);
  assert.notEqual(r.g.ai.agents.get('g')!.state, 'idle', 'heard the footsteps');
});

test('stealth: someone in plain view builds suspicion before the alarm; sneaking and distance slow it', () => {
  const r = guard(-20, Math.PI); // the guard faces +z, toward the player 20 m off
  r.step(0.6);
  assert.equal(r.g.ai.agents.get('g')!.state, 'idle', 'not instant');
  r.step(3);
  assert.notEqual(r.g.ai.agents.get('g')!.state, 'idle', 'noticed');
  const q = guard(-22, Math.PI);
  q.g.setContext({ crouch: true });
  q.step(6);
  assert.equal(q.g.ai.agents.get('g')!.state, 'idle', 'crouched at 22 m: out of his range');
});

test('takedown from behind: knockout with fists, lethal with a blade; only on the unaware', () => {
  const r = guard(-1.0, 0);
  r.g.setContext({ crouch: true, speed: 0.5 });
  const t = r.g.takedown();
  assert.deepEqual(t, { id: 'g', lethal: false });
  assert.ok(r.g.ai.agents.get('g')!.knockedOut);
  assert.ok(!r.g.health.get('g').injuries.includes('dead'));
  const k = rig('char.delphine_moore');
  k.g.spawnCombatant({ id: 'g', faction: 'hood', squad: 's', pos: [0, 0, -1], yaw: 0, weapon: null });
  k.g.equip('weapon.knife');
  assert.equal(k.g.takedown()?.lethal, true);
  const f = guard(-1.0, Math.PI); // facing the player
  assert.equal(f.g.takedown(), null, 'not from the front');
});

// ---- mission stealth (stealth/stealth.ts): narrative's sneak (M20) and disguise (M15)
import { Stealth, STEALTH } from '../stealth/stealth';
const clear = () => true;
const P = (o: Partial<import('../stealth/stealth').StealthPlayer> = {}) => ({ x: 0, z: 0, crouch: false, speed: 0, sprinting: false, noise: 0, light: 1, outfit: null, carrying: 'none', weaponDrawn: false, ...o });
const run = (s: Stealth, secs: number, p: ReturnType<typeof P>, los = clear) => { for (let t = 0; t < secs; t += 1 / 30) s.update(1 / 30, p, los); };

test('sneak: behind a watcher you pass; in his cone in a restricted room the meter fills, curious then searching then spotted', () => {
  const s = new Stealth(); const ev: any[] = []; s.on((e) => ev.push(e));
  s.begin({ watchers: [{ id: 'sec', name: "Lisle's secretary", at: [0, -8], yaw: 0 }], zones: [{ id: 'records', x: 0, z: 0, r: 20, restricted: true }] });
  // the secretary faces -z; the player at the origin is behind her
  run(s, 6, P({ crouch: true, speed: 1, noise: 2 }));
  assert.equal(s.view().meter, 0, 'unseen behind her, sneaking');
  // she turns round
  s.watchers.get('sec')!.yaw = Math.PI;
  run(s, 0.3, P({ speed: 1.2, noise: 6 }));
  assert.equal(s.view().state, 'calm', 'not instant at 8 m');
  run(s, 1.5, P({ speed: 1.2, noise: 6 }));
  assert.ok(ev.some((e) => e.kind === 'curious'));
  run(s, 3, P({ speed: 1.2, noise: 6 }));
  assert.ok(ev.some((e) => e.kind === 'spotted' && e.resolution === 'detected'));
  assert.ok(s.detected);
});

test('sneak: crouching, staying still and the dark slow the meter; a gun out or arm\'s length is immediate', () => {
  const fill = (p: ReturnType<typeof P>, secs = 1) => { const s = new Stealth(); s.begin({ watchers: [{ id: 'g', at: [0, -10], yaw: Math.PI }], zones: [{ id: 'z', x: 0, z: 0, r: 30, restricted: true }] }); run(s, secs, p); return s.view().meter; };
  const walk = fill(P({ speed: 1.2 })), crouch = fill(P({ speed: 1.2, crouch: true })), dark = fill(P({ speed: 1.2, light: 0.1 })), still = fill(P({ speed: 0 }));
  assert.ok(crouch < walk * 0.6 && dark < walk * 0.6 && still < walk, `walk ${walk} crouch ${crouch} dark ${dark} still ${still}`);
  assert.equal(fill(P({ weaponDrawn: true }), 0.5), 1);
  const s = new Stealth(); s.begin({ watchers: [{ id: 'g', at: [0, -2], yaw: Math.PI }], zones: [] }); run(s, 0.1, P({ speed: 1 }));
  assert.equal(s.view().meter, 1, 'face to face at 2 m');
});

test('sneak: a public place is nothing to see unless you do something odd; heard sprinting in a restricted room', () => {
  const s = new Stealth(); s.begin({ watchers: [{ id: 'g', at: [0, -8], yaw: Math.PI }], zones: [] });
  run(s, 4, P({ speed: 1.3, noise: 6 }));
  assert.equal(s.view().meter, 0, 'walking down a public corridor');
  run(s, 1, P({ speed: 6, sprinting: true, noise: 20 }));
  assert.ok(s.view().meter > 0.5, 'a man sprinting is odd');
  const h = new Stealth(); h.begin({ watchers: [{ id: 'g', at: [0, -6], yaw: 0 }], zones: [{ id: 'r', x: 0, z: 0, r: 20, restricted: true }] });
  run(h, 1, P({ speed: 6, sprinting: true, noise: 20 }));
  assert.ok(h.view().meter > 0.3, 'heard behind him');
  assert.ok(Math.abs(Math.abs(h.watchers.get('g')!.yaw) - Math.PI) < 0.01, 'and he turned toward the sound');
});

test('spotted: an ally covers twice, then a bluff, then you are blown', () => {
  const s = new Stealth(); const ev: any[] = []; s.on((e) => ev.push(e));
  s.begin({ watchers: [{ id: 'g', at: [0, -6], yaw: Math.PI }], zones: [{ id: 'r', x: 0, z: 0, r: 20, restricted: true }], covers: 2, bluffs: 1 });
  run(s, 20, P({ speed: 1.2, noise: 6 }));
  assert.deepEqual(ev.filter((e) => e.kind === 'spotted').map((e) => e.resolution), ['covered', 'covered', 'bluff'], 'Marjorie covers you twice (6 s each), then you talk');
  assert.equal(s.pendingBluff, 'g');
  const m = s.view().meter; run(s, 2, P({ speed: 1.2 })); assert.equal(s.view().meter, m, 'frozen while you talk');
  assert.ok(s.resolveBluff(true)); assert.equal(s.detected, false);
  run(s, 10, P({ speed: 1.2, noise: 6 }));
  assert.equal(ev.filter((e) => e.kind === 'spotted').at(-1).resolution, 'detected');
});

test('disguise: carrying ice among the crew you pass; running, crouching or a gun gives you away; the knower looks closely', () => {
  const mk = (knower = false) => { const s = new Stealth(); s.begin({ watchers: [{ id: 'wurtz_man', at: [0, -6], yaw: Math.PI, knower }], zones: [{ id: 'dock', x: 0, z: 0, r: 20, restricted: true }], disguise: { role: 'ice_crew', holds: 'crate' } }); return s; };
  const a = mk(); run(a, 6, P({ speed: 1.2, carrying: 'crate', noise: 6 }));
  assert.ok(a.view().meter < 0.35, `in role (${a.view().meter})`);
  const b = mk(); run(b, 2, P({ speed: 1.2, carrying: 'none', noise: 6 }));
  assert.ok(b.view().meter > 0.7, 'put the ice down and you are a stranger on his dock');
  const c = mk(); run(c, 1.5, P({ speed: 5, carrying: 'crate', noise: 12 }));
  assert.ok(c.view().meter > 0.5, 'running with the ice is odd');
  const k = new Stealth(); k.begin({ watchers: [{ id: 'k', at: [0, -3], yaw: Math.PI, knower: true }], zones: [{ id: 'dock', x: 0, z: 0, r: 20, restricted: true }], disguise: { role: 'ice_crew', holds: 'crate' } });
  run(k, 2.5, P({ speed: 1, carrying: 'crate', noise: 6 }));
  assert.equal(k.view().meter, 1, 'a knower at 3 m sees a new face');
  const o = new Stealth(); o.begin({ watchers: [{ id: 'g', at: [0, -6], yaw: Math.PI }], zones: [{ id: 'z', x: 0, z: 0, r: 20, restricted: true }], disguise: { role: 'waiter', outfits: ['outfit.white_jacket'] } });
  run(o, 4, P({ speed: 1.2, outfit: 'outfit.white_jacket', noise: 6 }));
  assert.ok(o.view().meter < 0.35, 'the right outfit works too');
});

test('stealth in the facade: watchers bound to an AI agent follow him; taking him down removes his eyes; the view is for UI', () => {
  const r = guard(-8, Math.PI);
  const ev: any[] = []; r.g.on('stealth', (e: any) => ev.push(e));
  r.g.beginStealth({ watchers: [{ id: 'g', actor: 'g' }], zones: [{ id: 'room', x: 0, z: 0, r: 30, restricted: true }] });
  r.g.setContext({ speed: 1.2 });
  r.step(1);
  const v = r.g.stealthView();
  assert.ok(v.meter > 0 && v.from?.id === 'g' && v.watchers[0].sees, JSON.stringify(v));
  assert.ok(Math.abs(v.watchers[0].z - -8) < 0.5, 'his position comes from the agent');
  r.g.ai.knockOut('g');
  r.step(0.1);
  assert.equal(r.g.stealthView().watchers.length, 0, 'out cold: no eyes');
  void STEALTH;
});

test("narrative's objectives map to a stealth section: M20's sneak (two covers, a bluff) and M15's disguise (carry the ice)", async () => {
  const { stealthFromObjective } = await import('../stealth/stealth');
  const posts: Record<string, any> = { "Lisle's secretary": { id: 'sec', at: [2, -5], yaw: 0 }, 'a guard': { id: 'guard', patrol: [[0, -10], [6, -10]] }, "Wurtz's man": { id: 'wm', actor: 'npc.wurtz_man', knower: true } };
  const m20 = stealthFromObjective({ type: 'sneak', sightCones: ["Lisle's secretary", 'a guard'], onSpotted: 'bluff: Nick claims he was looking for the washroom', covers: 2 }, (n) => posts[n] ?? null, { id: 'interior.lisle_records', x: 0, z: -8, r: 10 });
  assert.equal(m20.watchers.length, 2); assert.equal(m20.covers, 2); assert.equal(m20.bluffs, 1); assert.equal(m20.zones[0].restricted, true); assert.equal(m20.disguise, null);
  const m15 = stealthFromObjective({ type: 'disguise', role: 'ice_crew', holds: 'crate', watchers: ["Wurtz's man"] }, (n) => posts[n] ?? null, { id: 'dock', x: 0, z: 0, r: 15 });
  assert.deepEqual(m15.disguise, { role: 'ice_crew', outfits: undefined, holds: 'crate' }); assert.equal(m15.watchers[0].knower, true);
});

test('room-wide alerts: a searching watcher shouts to those within 12 m; a guard with a radio alerts the whole zone', () => {
  const s = new Stealth(); const ev: any[] = []; s.on((e) => ev.push(e));
  s.begin({ watchers: [{ id: 'sec', at: [0, -6], yaw: Math.PI }, { id: 'clerk', at: [8, -10], yaw: 0 }, { id: 'far', at: [40, -40], yaw: 0 }], zones: [{ id: 'office', x: 0, z: 0, r: 80, restricted: true }] });
  run(s, 2.5, P({ speed: 1.2, noise: 6 }));
  assert.ok(ev.some((e) => e.kind === 'alerted' && e.watcher === 'clerk' && e.by === 'sec'), 'the clerk 8 m away heard the shout');
  assert.ok(!ev.some((e) => e.kind === 'alerted' && e.watcher === 'far'), 'the far one did not');
  assert.ok(s.watchers.get('clerk')!.suspicion >= 0.35);
  const g = new Stealth(); const ev2: any[] = []; g.on((e) => ev2.push(e));
  g.begin({ watchers: [{ id: 'guard', at: [0, -6], yaw: Math.PI, radio: true }, { id: 'far', at: [40, -40], yaw: 0 }], zones: [{ id: 'office', x: 0, z: 0, r: 80, restricted: true }] });
  run(g, 2.5, P({ speed: 1.2, noise: 6 }));
  assert.ok(ev2.some((e) => e.kind === 'alerted' && e.watcher === 'far' && e.by === 'guard'), 'the radio reaches the zone');
});

test('a thrown coin: calm watchers in earshot go and look, look about, and go back to their post', () => {
  const s = new Stealth(); s.begin({ watchers: [{ id: 'sec', at: [0, -6], yaw: Math.PI }, { id: 'deaf', at: [30, 0], yaw: 0 }], zones: [{ id: 'z', x: 0, z: 0, r: 60, restricted: true }] });
  const going = s.noise([6, -10], 12);
  assert.deepEqual(going, ['sec']);
  run(s, 6, P({ x: -20, z: 20 }));
  const w = s.watchers.get('sec')!;
  assert.ok(Math.hypot(w.x - 6, w.z - -10) < 1.5, 'went to the noise');
  run(s, 12, P({ x: -20, z: 20 }));
  assert.ok(Math.hypot(w.x - 0, w.z - -6) < 0.6 && Math.abs(w.yaw - Math.PI) < 1e-6, 'back at the desk, facing as before');
  // the facade: a penny, 15 m reach
  const r = guard(-30, 0);
  r.g.beginStealth({ watchers: [{ id: 'post', at: [5, -8], yaw: Math.PI }], zones: [] });
  const m0 = r.g.inv.ensure('char.teddy_arce').money;
  assert.deepEqual(r.g.throwDistraction([8, -12]), ['post']);
  assert.equal(r.g.inv.ensure('char.teddy_arce').money, m0 - 1);
  assert.equal(r.g.throwDistraction([0, -40]), null, 'too far to throw');
});

test("Marjorie's cover lines: 'cover' while she has covers, 'cover_spent' once she's out", () => {
  const r = guard(-30, 0);
  const barks: any[] = []; r.g.on('bark', (e: any) => barks.push(e));
  r.g.beginStealth({ watchers: [{ id: 'sec', at: [0, -6], yaw: Math.PI }], zones: [{ id: 'r', x: 0, z: 0, r: 40, restricted: true }], covers: 1, coverBy: 'char.marjorie_kell', coverBarks: 'barks.marjorie_cover' });
  r.g.setContext({ speed: 1.2 });
  r.step(20);
  const mine = barks.filter((b) => b.id === 'char.marjorie_kell').map((b) => b.context);
  assert.deepEqual(mine, ['cover', 'cover_spent']);
  assert.ok(barks.every((b) => b.id !== 'char.marjorie_kell' || b.bark === 'barks.marjorie_cover'));
});

test("the secretary's phone: searching, she calls security; the zone hears in 3 s unless you get to her first", () => {
  const mk = () => { const s = new Stealth(); const ev: any[] = []; s.on((e) => ev.push(e));
    s.begin({ watchers: [{ id: 'sec', at: [0, -6], yaw: Math.PI, phone: { countsAsRadio: true, delaySec: 3 } }, { id: 'far', at: [40, -40], yaw: 0 }], zones: [{ id: 'office', x: 0, z: 0, r: 80, restricted: true }] }); return { s, ev }; };
  const a = mk();
  run(a.s, 1.3, P({ speed: 1.2, noise: 6 }));
  assert.ok(a.ev.some((e) => e.kind === 'calling'));
  run(a.s, 3.5, P({ x: -30, z: 30 })); // walk off: she gets through
  assert.ok(a.ev.some((e) => e.kind === 'calledIn') && a.ev.some((e) => e.kind === 'alerted' && e.watcher === 'far'));
  const b = mk();
  run(b.s, 1.3, P({ speed: 1.2, noise: 6 }));
  run(b.s, 0.5, P({ x: 0, z: -4.5 })); // at her desk before she finishes dialling
  assert.ok(b.ev.some((e) => e.kind === 'callInterrupted') && !b.ev.some((e) => e.kind === 'calledIn'));
});

test("audio: stealth barks carry the watcher's head position and bark pool; raising the alarm is a positioned shout or radio call", () => {
  const r = rig(); const barks: any[] = []; r.g.on('bark', (e) => barks.push(e));
  r.g.beginStealth({ watchers: [{ id: 'sec', at: [0, -8], yaw: Math.PI, pool: 'barks.office', radio: true }, { id: 'clerk', at: [3, -8], yaw: 0 }], zones: [{ id: 'z', x: 0, z: 0, r: 20, restricted: true }] });
  r.g.setContext({ speed: 1.2 });
  r.step(4);
  const cur = barks.find((b) => b.bark === 'stealth_curious' && b.id === 'sec');
  assert.ok(cur, 'curious bark'); assert.equal(cur.pool, 'barks.office'); assert.equal(cur.at[0], 0); assert.equal(cur.at[2], -8); assert.ok(cur.at[1] > 1);
  const call = barks.find((b) => b.id === 'sec' && (b.bark === 'stealth_radio' || b.bark === 'stealth_shout'));
  assert.ok(call, 'the alarm is voiced'); assert.equal(call.bark, 'stealth_radio', 'he has a radio'); assert.equal(call.pool, 'barks.office');
});

import { interiorWatcher, interiorZone, type InteriorStealth } from '../stealth/stealth';
test("interiors' markup by name: a post (the desk phone makes her a caller), a patrol walked there and back, a zone", () => {
  const m: InteriorStealth = {
    posts: { 'reception desk': { at: [10, 4], y: 30, yaw: Math.PI, props: ['desk_phone'] } },
    patrols: { guard: { loop: false, points: [{ name: 'corridor east', at: [0, 0], y: 30 }, { name: 'records door', at: [0, -10], y: 30 }, { name: 'elevator bank', at: [8, -10], y: 30 }] } },
    zones: { 'interior.lisle_records': { x: 2, z: -8, y: 30, r: 6, restricted: true } },
  };
  const sec = interiorWatcher(m, 'reception desk', { id: 'sec', pool: 'barks.office' })!;
  assert.deepEqual([sec.at, sec.yaw, sec.pool], [[10, 4], Math.PI, 'barks.office']); assert.ok(sec.phone);
  const g = interiorWatcher(m, 'guard', { id: 'guard', radio: true })!;
  assert.equal(g.patrol!.length, 4, 'there and back: east, records, elevators, records'); assert.ok(Math.abs(g.yaw!) < 1e-9, 'faces the first leg (-z)');
  assert.deepEqual(interiorZone(m, 'interior.lisle_records', 'records'), { id: 'records', x: 2, z: -8, r: 6, restricted: true });
  assert.equal(interiorWatcher(null, 'guard'), null, 'not streamed in yet');
  assert.equal(interiorWatcher(m, 'nobody'), null);
});
