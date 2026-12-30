import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { SPRINT_TEACH_M } from '../meta/teach';

const M1_STICKUP = { id: 'o7', mode: 'takedown' as const, targets: [{ archetype: 'npc.stickup_man', count: 1 }], nonLethalAllowed: true, /** as in content/missions/dusk_on_broadway.json */ tutorial: 'melee + disarm' };

test('a melee objective: the targets spawn without guns, the player gets the objective\'s weapon, it\'s won when they\'re all out', () => {
  const r = rig();
  const squad = r.g.beginCombatObjective({ id: 'o4b', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 2 }], weapons: ['item.tire_iron'] }, [0, 0, 0]);
  assert.ok(squad);
  const s0 = r.g.combatObjectiveState()!;
  assert.equal(s0.alive, 2); assert.equal(s0.done, false);
  const ids = [...r.g.ai.agents.values()].filter((a) => a.squad === squad);
  assert.ok(ids.every((a) => a.gun === null), 'a melee fight: nobody draws');
  assert.equal(r.g.inv.ensure('char.teddy_arce').equipped, 'weapon.pipe', 'the tire iron is in hand');
  r.g.ai.knockOut(ids[0].id); ids[1].state = 'flee';
  assert.equal(r.g.combatObjectiveState()!.done, true);
});

test('takedown (M1): the stick-up man holds you up without firing; a heavy blow knocks the gun out; you pick it up', () => {
  const r = rig(); r.g.inv.ensure('char.teddy_arce').items.clear();
  const taught: string[] = []; r.g.on('teach', (e) => taught.push(e.verb));
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0];
  assert.ok(a.gun && a.holdUp, 'gun out, holding');
  assert.ok(taught.includes('disarm'), 'the disarm card is asked for');
  let shots = 0; r.g.on('shot', (e) => { if (e.shooter === a.id) shots++; });
  r.step(6);
  assert.equal(shots, 0, 'a hold-up: the gun stays on you, no shot');
  // step in and throw a heavy
  a.pos[0] = 0; a.pos[2] = -1.0;
  let disarmed = false; r.g.on('notice', (e) => { if (e.kind === 'disarmed') disarmed = true; });
  for (let i = 0; i < 6 && !disarmed; i++) { r.g.meleeAttack('heavy'); r.step(1.2); }
  assert.ok(disarmed, 'disarmed by a heavy blow');
  assert.equal(a.gun, null); assert.equal(r.g.droppedGuns.length, 1);
  assert.equal(r.g.teach.done.has('disarm'), true);
  // the gun lies a metre off: walk to it and pick it up
  const d = r.g.droppedGuns[0]; r.pos[0] = d.x; r.pos[2] = d.z;
  assert.match(r.g.contextAction()!.label, /Pick up/);
  r.g.doContextAction();
  assert.ok(r.g.inv.has('char.teddy_arce', 'item.snub'), 'the snub revolver is in your pockets');
  assert.equal(r.g.droppedGuns.length, 0);
});

test('drawing a gun on a hold-up breaks it', () => {
  const r = rig();
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0];
  r.g.equip('weapon.service'); r.g.setAiming(true);
  assert.equal(a.holdUp, false);
});

test('survive is won on the clock; defend is lost if the one you protect goes down; waves come in turn', () => {
  const r = rig();
  r.g.beginCombatObjective({ mode: 'survive', targets: [{ archetype: 'npc.plainclothes', count: 2 }], durationSec: 2 }, [0, 0, 0]);
  r.step(1); assert.equal(r.g.combatObjectiveState()!.done, false); assert.ok(r.g.combatObjectiveState()!.remaining! > 0);
  r.step(1.2); assert.equal(r.g.combatObjectiveState()!.done, true);

  const q = rig();
  q.g.healthSys.register('char.odessa_pruitt', { maxHp: 100 });
  q.g.beginCombatObjective({ mode: 'defend', targets: [{ archetype: 'npc.prentiss_mover', count: 4 }], protect: 'char.odessa_pruitt', waves: [2, 2] }, [0, 0, 0]);
  const s = q.g.combatObjectiveState()!; assert.equal(s.waves, 2); assert.equal(s.alive, 2, 'the first wave');
  for (const a of q.g.ai.agents.values()) q.g.ai.knockOut(a.id);
  { const b = q.g.combatObjectiveState()!; assert.deepEqual([b.wave, b.alive, b.done], [1, 0, false], 'a breath first'); q.step(2.1); }
  const s2 = q.g.combatObjectiveState()!; assert.equal(s2.wave, 2); assert.equal(s2.alive, 2, 'the second wave is in');
  q.g.healthSys.state('char.odessa_pruitt')!.dead = true;
  assert.equal(q.g.combatObjectiveState()!.failed, 'protect_down');
  q.g.endCombatObjective();
  assert.equal([...q.g.ai.agents.values()].filter((a) => a.alive && !a.knockedOut).length, 0, 'whoever was still standing leaves');
});

test('teach: walking 20 m asks for the sprint once; sprinting is the use; it survives a save', () => {
  const r = rig();
  const seen: string[] = []; r.g.on('teach', (e) => seen.push(`teach:${e.verb}`)); r.g.on('taught', (e) => seen.push(`taught:${e.verb}`));
  r.g.setContext({ speed: 1.5, sprinting: false });
  r.step((SPRINT_TEACH_M - 2) / 1.5); assert.ok(!seen.includes('teach:sprint'));
  r.step(4 / 1.5); assert.equal(seen.filter((x) => x === 'teach:sprint').length, 1);
  r.step(10); assert.equal(seen.filter((x) => x === 'teach:sprint').length, 1, 'once');
  r.g.setContext({ speed: 6, sprinting: true }); r.step(0.1);
  assert.ok(seen.includes('taught:sprint'));
  const save = r.g.serialize();
  const q = rig(); q.g.deserialize(JSON.parse(JSON.stringify(save)));
  assert.ok(q.g.teach.done.has('sprint'));
  const again: string[] = []; q.g.on('teach', (e) => again.push(e.verb)); q.g.setContext({ speed: 1.5, sprinting: false }); q.step(30);
  assert.ok(!again.includes('sprint'), 'never retaught');
});

test('teach: the first fight asks for melee, then for a heavy after two light blows land', () => {
  const r = rig();
  const seen: string[] = []; r.g.on('teach', (e) => seen.push(e.verb)); r.g.on('taught', (e) => seen.push(`done:${e.verb}`));
  r.g.beginCombatObjective({ mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 1 }] }, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0]; a.pos[0] = 0; a.pos[2] = -1.0; a.state = 'charge';
  r.step(0.5);
  assert.ok(seen.includes('melee'));
  for (let i = 0; i < 12 && !seen.includes('heavy'); i++) { r.g.meleeAttack('light'); r.step(0.6); a.pos[0] = 0; a.pos[2] = -1.0; }
  assert.ok(seen.includes('done:melee'), 'a landed blow'); assert.ok(seen.includes('heavy'), 'then the heavy is asked for');
});

test("narrative's archetype combat blocks win over gameplay's table: weapon (item id), hp, nerve, surrender", () => {
  const r = rig();
  r.g.loadArchetypeCombat({ 'npc.stickup_man': { weapon: 'item.pipe', hp: 80, nerve: 0.25, surrender: false } });
  r.g.beginCombatObjective({ mode: 'firefight', targets: [{ archetype: 'npc.stickup_man', count: 1 }] }, [0, 0, 0]);
  const a = [...r.g.ai.agents.values()][0];
  assert.equal(a.gun, null, 'the pipe is a melee weapon: no gun');
  assert.equal(a.melee.id, 'weapon.pipe');
  assert.equal(r.g.healthSys.state(a.id)!.maxHp, 80);
  assert.equal(a.bravery, 0.25); assert.equal(a.noSurrender, true);
  // the content loader hands them over too
  const q = rig();
  const g2 = new (q.g.constructor as any)({ quality: 'high', content: { items: null, shops: null, weapons: null, archetypes: { 'npc.x': { hp: 150 } } } });
  assert.equal(g2.archetypeCombat.get('npc.x').hp, 150);
});

test("enemyWeapons (narrative f74a257e) arm the targets in turn; `weapons` stays the player's", () => {
  const r = rig();
  r.g.beginCombatObjective({ mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 2 }], enemyWeapons: ['item.pipe', 'item.bat'], weapons: ['item.tire_iron'] }, [0, 0, 0]);
  const ms = [...r.g.ai.agents.values()].map((a) => a.melee.id).sort();
  assert.deepEqual(ms, ['weapon.bat', 'weapon.pipe']);
  assert.equal(r.g.inv.ensure('char.teddy_arce').equipped, 'weapon.pipe', "the player's tire iron");
});

test('a teach goes out once per verb, even when the fight asks for it and the first-need check sees it too', () => {
  const r = rig();
  const seen: string[] = []; r.g.on('teach', (e) => seen.push(e.verb));
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0]; a.pos[2] = -2;
  r.step(1);
  assert.equal(seen.filter((v) => v === 'disarm').length, 1);
});

test('agentLook: the engine reads what a fighter looks like by id', () => {
  const r = rig();
  r.g.beginCombatObjective({ mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 1 }, { character: 'char.jimmy_brannock' }] }, [0, 0, 0]);
  const ids = [...r.g.ai.agents.keys()];
  assert.deepEqual(ids.map((id) => r.g.agentLook(id)), [{ archetype: 'npc.prentiss_mover' }, { character: 'char.jimmy_brannock' }]);
  assert.equal(r.g.agentLook('nobody'), null);
});

test('melee assist (first-hour bot, M1 o7): the swing turns to the stick-up man in reach even if the camera faces away', () => {
  const r = rig(); r.g.inv.ensure('char.teddy_arce').items.clear();
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0];
  // the live geometry: he's 0.7 m off, behind-left of where the camera points (camera faces -z; him at 2.6 rad)
  a.pos[0] = -0.36; a.pos[2] = 0.6;
  let disarmed = false, whiffs = 0;
  r.g.on('notice', (e: any) => { if (e.kind === 'disarmed') disarmed = true; });
  r.g.on('melee', (e: any) => { if (e.kind === 'whiff') whiffs++; });
  for (let i = 0; i < 4 && !disarmed; i++) { r.g.meleeAttack('heavy'); r.step(1.2); }
  assert.ok(disarmed, `a heavy blow lands and knocks the gun out (whiffs ${whiffs})`);
  // nobody in reach: the swing goes where the camera points (no snap across the street)
  const q = rig(); q.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const b = [...q.g.ai.agents.values()][0]; b.pos[0] = 0; b.pos[2] = 6;
  let qw = 0; q.g.on('melee', (e: any) => { if (e.kind === 'whiff') qw++; });
  q.g.meleeAttack('light'); q.step(1);
  assert.equal(qw, 1, 'out of reach: a whiff, no assist');
});

test('a fight anchored on the player (no place of its own): the gunman stands in front of him, on his floor, short of a wall', () => {
  // M1's stick-up: the engine anchors on the player at street ground height; the lobby floor is 0.6 m up and he faces +x
  const r = rig(); r.pos[0] = 10; r.pos[1] = 0.6; r.pos[2] = 4; r.dir[0] = 1; r.dir[1] = 0; r.dir[2] = 0;
  r.g.beginCombatObjective(M1_STICKUP, [10, 0, 4], 0);
  const a = [...r.g.ai.agents.values()][0];
  assert.ok(Math.abs(a.pos[0] - 13) < 0.01 && Math.abs(a.pos[2] - 4) < 0.01, `3 m ahead along +x, got ${a.pos.map((v) => v.toFixed(2))}`);
  assert.equal(a.pos[1], 0.6, 'on the lobby floor, not the street');
  // a wall 2.2 m ahead: he stands 0.8 m short of it
  const q = rig(); q.dir[0] = 1; q.dir[1] = 0; q.dir[2] = 0;
  q.g.world.add({ id: 'lobbyWall', c: [2.35, 1.5, 0], h: [0.15, 1.5, 3], yaw: 0, material: 'brick' });
  q.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const b = [...q.g.ai.agents.values()][0];
  assert.ok(Math.abs(b.pos[0] - 1.4) < 0.25 && b.pos[0] < 2.2 - 0.5, `this side of the wall, got x ${b.pos[0].toFixed(2)}`);
  // a placed fight (the engine passes the objective's own spot, away from the player) is left where it was put
  const s = rig(); s.g.beginCombatObjective(M1_STICKUP, [20, 0, 0], 0);
  const c = [...s.g.ai.agents.values()][0];
  assert.ok(Math.abs(c.pos[0] - 20) < 0.01 && Math.abs(c.pos[2] + 3) < 0.01, 'anchor + forward(0)·3, as before');
});

test('walls hold: a disarmed stick-up man in a lobby does not flee or take cover through the wall', () => {
  // a 6 x 6 m lobby (walls 3 m tall) around the player, a parked car out on the street beyond the north wall
  const r = rig(); const W = r.g.world;
  W.add({ id: 'wN', c: [0, 1.5, -3.2], h: [3.4, 1.5, 0.15], yaw: 0, material: 'brick' });
  W.add({ id: 'wS', c: [0, 1.5, 3.2], h: [3.4, 1.5, 0.15], yaw: 0, material: 'brick' });
  W.add({ id: 'wE', c: [3.2, 1.5, 0], h: [0.15, 1.5, 3.4], yaw: 0, material: 'brick' });
  W.add({ id: 'wW', c: [-3.2, 1.5, 0], h: [0.15, 1.5, 3.4], yaw: 0, material: 'brick' });
  r.g.addCover('streetCar', [0, 0.65, -9], [2.3, 0.65, 0.9], 0);
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0];
  // cover out on the street is not his: the best reachable cover is none
  const c = r.g.cover.best(a.pos[0], a.pos[2], 0, 0, { who: a.id, maxDist: 22, reachable: (ax, az, bx, bz) => !W.blocked(ax, az, bx, bz, 1.7) });
  assert.equal(c, null, `no cover through the wall, got ${c?.id}`);
  // he breaks and runs: he stays inside the lobby
  a.state = 'flee'; a.gun = null; a.holdUp = false;
  r.step(6);
  assert.ok(Math.abs(a.pos[0]) < 3.1 && Math.abs(a.pos[2]) < 3.1, `inside the walls, got ${a.pos.map((v) => v.toFixed(2))}`);
});

test('the stick-up tutorial: a light blow rocks the gunman, the heavy takes the gun, and he never gets a shot off', () => {
  const r = rig(); r.g.inv.ensure('char.teddy_arce').items.clear();
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0];
  a.pos[0] = 0; a.pos[2] = -1.0; // at arm's length
  let shots = 0; r.g.on('shot', (e) => { if (e.shooter === a.id) shots++; });
  let disarmed = false; r.g.on('notice', (e) => { if (e.kind === 'disarmed') disarmed = true; });
  const hp0 = r.g.healthSys.state('player')!.hp;
  // the first-hour bot's timing: tap V (light), 0.5 s, hold V (heavy)
  r.g.meleeAttack('light'); r.step(0.5); r.g.meleeAttack('heavy'); r.step(1.2);
  for (let i = 0; i < 3 && !disarmed; i++) { r.g.meleeAttack('heavy'); r.step(1.2); }
  assert.ok(disarmed, 'disarmed');
  assert.equal(shots, 0, `no shot while rocked (${shots})`);
  assert.equal(r.g.healthSys.state('player')!.hp, hp0, 'Teddy unhurt');
});

test('a counter between them: the gunman spawns on the near side of it, not behind it', () => {
  const r = rig(); r.dir[0] = 1; r.dir[1] = 0; r.dir[2] = 0;
  // a desk 1.0 m tall, 2.0 m ahead: under a chest-high ray
  r.g.world.add({ id: 'desk', c: [2.3, 0.5, 0], h: [0.3, 0.5, 1.5], yaw: 0, material: 'wood' });
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0];
  assert.ok(a.pos[0] < 2.0, `this side of the desk, got x ${a.pos[0].toFixed(2)}`);
});

test('close up to the counter and facing it: the gunman gets open floor to one side, not a place in the counter', () => {
  // run pl12: Teddy at the Corwin's desk, 0.9 m from it; the man stood 1.6 m on, inside it, and 362 blows did not reach him
  const r = rig(); r.dir[0] = 1; r.dir[1] = 0; r.dir[2] = 0;
  r.g.world.add({ id: 'desk', c: [1.3, 0.5, 0], h: [0.4, 0.5, 2], yaw: 0, material: 'wood' });
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0); const a = [...r.g.ai.agents.values()][0];
  assert.ok(!(a.pos[0] > 0.6 && a.pos[0] < 2 && Math.abs(a.pos[2]) < 2.2), `in the desk: ${a.pos.map((v) => v.toFixed(2))}`); assert.ok(Math.hypot(a.pos[0], a.pos[2]) > 1.3);
});

test('Mr. Hollis in his door beside the movers: their swings at Teddy do not kill him, and those of Teddy pass him by; whom the job protects can be hurt', () => {
  const beaten = (protect?: string) => { const r = rig(), at: [number, number, number] = [0.5, 0, -0.6]; r.g.bindCast('char.walter_hollis', { pos: () => at, yaw: () => 0 }); const hp = () => r.g.healthSys.state('char.walter_hollis')?.hp ?? 0, full = hp();
    r.g.beginCombatObjective({ id: 'o4b', mode: protect ? 'defend' : 'melee', ...(protect ? { protect, durationSec: 40 } : {}), targets: [{ archetype: 'npc.prentiss_mover', count: 2 }] }, [0, 0, 0]);
    for (let i = 0; i < 40; i++) { r.g.healthSys.heal('player', 100); if (!protect) r.g.meleeAttack('light'); /* (he only stands there: beaten, the two would not get to Mr. Hollis) */ r.step(0.6); } return full - hp(); };
  assert.equal(beaten(), 0); assert.ok(beaten('char.walter_hollis') > 0, 'the one to protect is in danger');
});
test('two of them take turns, and the first fights of the story can be won by one who is slow to begin', () => {
  let won = 0; for (let n = 0; n < 10; n++) { const r = rig('char.teddy_arce', { armed: false }); for (let i = 0; i < n * 7; i++) r.g.rng.next(); let down = false; r.g.on('wasted', () => { down = true; }); const swings: number[] = []; let t = 0;
    r.g.beginCombatObjective({ id: 'x', mode: 'melee', level: 'easy', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }] }, [0, 0, 0]); r.g.ai.on('meleeStart', () => swings.push(t));
    for (let next = 3; t < 60 && !down && !r.g.combatObjectiveState()!.done; t += 1 / 30) { const f = [...r.g.ai.agents.values()].filter((a) => a.alive && !a.knockedOut).sort((a, b) => Math.hypot(a.pos[0] - r.pos[0], a.pos[2] - r.pos[2]) - Math.hypot(b.pos[0] - r.pos[0], b.pos[2] - r.pos[2]))[0]; if (f) { const L = Math.hypot(f.pos[0], f.pos[2]) || 1; r.dir[0] = f.pos[0] / L; r.dir[2] = f.pos[2] / L; if (t >= next && L < 2) { r.g.meleeAttack('light'); next = t + 1; } } r.step(1 / 30); }
    if (!down) won++; for (let i = 1; i < swings.length; i++) assert.ok(swings[i] - swings[i - 1] > 1.2, `turns: ${(swings[i] - swings[i - 1]).toFixed(2)} s apart`); }
  assert.ok(won >= 9, `won ${won} of 10`);
});
test('the net: a man shut in a counter, whom no blow reaches, is out on open floor after 20 s; one who can be fought is left alone', () => {
  const r = rig(); r.g.beginCombatObjective({ id: 'x', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 1 }] }, [0, 0, 0]); const a = [...r.g.ai.agents.values()][0]; let freed = 0; r.g.on('notice', (e) => { if (e.kind === 'fighterFreed') freed++; });
  // four walls round him, 2.6 m off
  Object.assign(a.pos, [0, 0, -2.6]); for (const [i, c, h] of [[0, [0, 1, -2.1], [0.6, 1, 0.05]], [1, [0, 1, -3.1], [0.6, 1, 0.05]], [2, [0.55, 1, -2.6], [0.05, 1, 0.5]], [3, [-0.55, 1, -2.6], [0.05, 1, 0.5]]] as [number, [number, number, number], [number, number, number]][]) r.g.world.add({ id: `w${i}`, c, h, yaw: 0, material: 'wood' });
  for (let t = 0; t < 15; t++) { r.g.meleeAttack('light'); r.step(1); } assert.equal(freed, 0, 'not at once'); for (let t = 0; t < 10 && !freed; t++) { r.g.meleeAttack('light'); r.step(1); } assert.equal(freed, 1);
  let close = 99; r.step(5, 1 / 30, () => { close = Math.min(close, Math.hypot(a.pos[0], a.pos[2])); }); assert.ok(close < 1.6, `he comes: ${close.toFixed(1)} m`);
  const q = rig(); q.g.beginCombatObjective({ id: 'x', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }] }, [0, 0, 0]); q.g.on('notice', (e) => { if (e.kind === 'fighterFreed') freed++; }); for (let t = 0; t < 40; t++) q.step(1); assert.equal(freed, 1, 'nobody else was moved');
});

test('two movers in a corridor: on its floor, not in its walls, facing him, and they come to him who stands still', () => {
  // M2's corridor in small: 1.7 m wide, 46 m up, shut at one end 2 m behind him
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const r = rig(); r.pos[1] = 46; r.dir[0] = dx; r.dir[2] = dz; const W = r.g.world, wall = (id: string, c: [number, number, number], h: [number, number, number]) => W.add({ id, c, h, yaw: 0, material: 'brick' });
    wall('floor', [8, 45.9, 0], [11, 0.1, 0.85]); wall('n', [8, 47.5, -1.05], [11, 1.6, 0.2]); wall('s', [8, 47.5, 1.05], [11, 1.6, 0.2]); wall('w', [-2.2, 47.5, 0], [0.2, 1.6, 1]); wall('box', [3, 46.6, -0.6], [0.4, 0.6, 0.25]);
    r.g.beginCombatObjective({ id: 'o4b', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }] }, [0, 0, 0]); const A = [...r.g.ai.agents.values()]; assert.equal(A.length, 2);
    for (const a of A) { assert.ok(Math.abs(a.pos[2]) < 0.6 && a.pos[0] > -1.8, `in the corridor: ${a.pos.map((v) => v.toFixed(2))}`); assert.ok(Math.abs(a.pos[1] - 46) < 0.05); assert.ok(!(Math.abs(a.pos[0] - 3) < 0.6 && a.pos[2] < -0.1), 'in the box'); assert.ok(Math.hypot(a.pos[0], a.pos[2]) >= 0.9); assert.ok(-Math.sin(a.yaw) * -a.pos[0] + -Math.cos(a.yaw) * -a.pos[2] > 0, 'faces him'); }
    assert.ok(Math.hypot(A[0].pos[0] - A[1].pos[0], A[0].pos[2] - A[1].pos[2]) > 0.5, 'not in each other');
    let close = 99; r.step(6, 1 / 30, () => { for (const a of A) close = Math.min(close, Math.hypot(a.pos[0] - r.pos[0], a.pos[2] - r.pos[2])); }); assert.ok(close < 1.6, `nearest ${close.toFixed(1)} m`);
  }
});

test('a nervous stick-up man still holds you up: low morale does not send him off to cover', () => {
  const r = rig(); r.g.inv.ensure('char.teddy_arce').items.clear();
  r.g.addCover('outside', [0, 0.65, -9], [2.3, 0.65, 0.9], 0); // cover he could reach, away from the player
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0];
  a.morale = 0.2; a.bravery = 0.2;
  const p0 = [...a.pos];
  r.step(20);
  assert.ok(a.holdUp, 'still holding');
  assert.ok(Math.hypot(a.pos[0] - p0[0], a.pos[2] - p0[2]) < 0.5, `stays put (moved ${Math.hypot(a.pos[0] - p0[0], a.pos[2] - p0[2]).toFixed(2)} m)`);
});

test('melee lock-on steps in: a swing at a gunman 1.6 m off (where bodies stop) lands, and the engine is told to lunge', () => {
  const r = rig(); r.g.inv.ensure('char.teddy_arce').items.clear();
  r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0);
  const a = [...r.g.ai.agents.values()][0];
  a.pos[0] = 0; a.pos[2] = -1.6;
  const lunges: any[] = []; r.g.on('notice', (e: any) => { if (e.kind === 'lunge') lunges.push(e); });
  let hits = 0; r.g.on('melee', (e: any) => { if (e.kind === 'hit' && e.attacker === 'player') hits++; });
  r.g.meleeAttack('light'); r.step(0.6);
  assert.equal(hits, 1, 'the punch lands');
  assert.equal(lunges.length, 1); assert.ok(lunges[0].distance > 0 && lunges[0].distance <= 0.8);
  // out of the step's range (3 m): no lunge is asked for
  r.step(1.5); a.pos[0] = 0; a.pos[2] = -3.0; r.g.meleeAttack('light');
  assert.equal(lunges.length, 1, 'no lunge at 3 m');
});

test('a melee fight anchored on the player in a small room: every target spawns inside the room with him', () => {
  const r = rig(); const W = r.g.world;
  // a 4 x 4 m hotel room around the player
  W.add({ id: 'n', c: [0, 1.5, -2.1], h: [2.2, 1.5, 0.1], yaw: 0, material: 'brick' });
  W.add({ id: 's', c: [0, 1.5, 2.1], h: [2.2, 1.5, 0.1], yaw: 0, material: 'brick' });
  W.add({ id: 'e', c: [2.1, 1.5, 0], h: [0.1, 1.5, 2.2], yaw: 0, material: 'brick' });
  W.add({ id: 'w', c: [-2.1, 1.5, 0], h: [0.1, 1.5, 2.2], yaw: 0, material: 'brick' });
  r.g.beginCombatObjective({ id: 'o4b', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }] } as any, [0, 0, 0], 0);
  const ags = [...r.g.ai.agents.values()];
  assert.equal(ags.length, 2);
  for (const a of ags) assert.ok(Math.abs(a.pos[0]) < 2 && Math.abs(a.pos[2]) < 2, `inside, got ${a.pos.map((v) => v.toFixed(2))}`);
  // and in a corridor running away from him, they come down the corridor, in front
  const q = rig(); const W2 = q.g.world;
  W2.add({ id: 'l', c: [-1.0, 1.5, -6], h: [0.1, 1.5, 8], yaw: 0, material: 'brick' });
  W2.add({ id: 'rr', c: [1.0, 1.5, -6], h: [0.1, 1.5, 8], yaw: 0, material: 'brick' });
  W2.add({ id: 'back', c: [0, 1.5, 1.2], h: [1.2, 1.5, 0.1], yaw: 0, material: 'brick' });
  q.g.beginCombatObjective({ id: 'o4b', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }] } as any, [0, 0, 0], 0);
  for (const a of q.g.ai.agents.values()) assert.ok(Math.abs(a.pos[0]) < 1 && a.pos[2] < -1.5, `down the corridor, got ${a.pos.map((v) => v.toFixed(2))}`);
});

test('upstairs fights stay upstairs: movers on the Corwin 11th floor keep its height (no snap to the street 46 m below)', () => {
  const r = rig(); r.pos[1] = 46; r.g.world.add({ id: 'floor11', c: [0, 45.9, 0], h: [10, 0.1, 10], yaw: 0, material: 'wood' });
  r.g.beginCombatObjective({ id: 'o4b', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }] } as any, [0, 0, 0], 0);
  r.step(5);
  for (const a of r.g.ai.agents.values()) assert.ok(Math.abs(a.pos[1] - 46) < 0.3, `on the 11th floor, got y ${a.pos[1].toFixed(2)}`);
  let hits = 0; r.g.on('melee', (e: any) => { if (e.kind === 'hit' && e.attacker === 'player') hits++; });
  for (let i = 0; i < 12 && !hits; i++) { for (const a of r.g.ai.agents.values()) { const L = Math.hypot(a.pos[0], a.pos[2]); if (L < 1.7) { r.dir[0] = a.pos[0] / L; r.dir[2] = a.pos[2] / L; } } r.g.healthSys.heal('player', 100); r.g.meleeAttack('light'); r.step(0.6); } // (they circle and take turns: he turns to whoever is near)
  assert.ok(hits >= 1, 'and a punch lands on the same floor');
});

test('a hold-up with a spot of its own: the man stands on it, facing the player, not on top of him', () => {
  for (const at of [[3, 0, 0], [0, 0, -3.8], [-2.5, 0, 2.5]] as [number, number, number][]) {
    const r = rig(); const p = (r.g as unknown as { player: { position(): [number, number, number] } }).player.position(), spot: [number, number, number] = [p[0] + at[0], p[1], p[2] + at[2]]; r.g.beginCombatObjective(M1_STICKUP, spot, 0, true);
    const a = [...r.g.ai.agents.values()].find((q) => q.id.startsWith('obj.'))!; assert.ok(Math.hypot(a.pos[0] - spot[0], a.pos[2] - spot[2]) < 0.05, `${a.pos} for ${spot}`);
  }
});

test('beaten and giving up: he backs off a step or two and goes down on the floor, and stays there', () => {
  const r = rig(), p = (r.g as unknown as { player: { position(): [number, number, number] } }).player.position(); r.g.beginCombatObjective(M1_STICKUP, [p[0] + 3, p[1], p[2]], 0, true);
  const a = [...r.g.ai.agents.values()].find((q) => q.id.startsWith('obj.'))!; a.pos[0] = p[0] + 0.3; a.pos[2] = p[2]; a.holdUp = false; a.state = 'surrender'; for (let i = 0; i < 60; i++) r.step(0.1);
  assert.equal(a.state, 'surrender'); const d = Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]); assert.ok(d > 1.4 && d < 2.5, `${d} m`); assert.equal(a.stance, 'crouch'); assert.deepEqual(a.vel, [0, 0]);
});

test('running into a dead end: he gives up there instead of jogging on the spot', () => {
  const r = rig(), g = r.g as unknown as { player: { position(): [number, number, number] }; ai: { update(dt: number, ctx: { walkable: (...n: number[]) => boolean }): void } }, p = g.player.position(); r.g.beginCombatObjective(M1_STICKUP, [p[0] + 3, p[1], p[2]], 0, true);
  const real = g.ai.update.bind(g.ai); g.ai.update = (dt, ctx) => real(dt, { ...ctx, walkable: (_x, _z, x, z) => x < p[0] + 5 && Math.abs(z - p[2]) < 1 }); // a blind alley, its end 5 m off
  const a = [...r.g.ai.agents.values()].find((q) => q.id.startsWith('obj.'))!; a.holdUp = false; a.state = 'flee'; for (let i = 0; i < 80; i++) r.step(0.1);
  assert.equal(a.state, 'surrender'); assert.ok(a.pos[0] < p[0] + 5.5); assert.equal(a.stance, 'crouch'); assert.deepEqual(a.vel, [0, 0]);
});

/** two movers and a man with his fists: how long he lasts, and whether he wins */
function brawl(level: 'easy' | 'normal' | 'hard', every: number) {
  const r = rig('char.teddy_arce', { armed: false }); r.g.beginCombatObjective({ id: 'o4b', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }], level }, [0, 0, 0], 0);
  const men = [...r.g.ai.agents.values()], hp = () => r.g.health.get('player') as unknown as { hp: number; dead: boolean }; for (const a of men) { a.target = 'player'; a.lastKnown = [0, 0]; a.state = 'charge'; } let t = 0, sw = 0, low = 100, down = 0;
  for (; t < 90; t += 1 / 30) { r.step(1 / 30); if (every && t - sw > every) { sw = t; const near = men.filter((a) => a.alive && !a.knockedOut && a.state !== 'surrender' && a.state !== 'flee').sort((a, b) => Math.hypot(a.pos[0], a.pos[2]) - Math.hypot(b.pos[0], b.pos[2]))[0]; if (near) { const L = Math.hypot(near.pos[0], near.pos[2]) || 1; r.dir[0] = near.pos[0] / L; r.dir[2] = near.pos[2] / L; (r.g as unknown as { melee: { attack(id: string, k: string): void } }).melee.attack('player', 'light'); } }
    const h = hp(); low = Math.min(low, h.hp); if (h.dead || h.hp <= 0 || r.has('wasted')) { down = t; break; } if (men.every((a) => !a.alive || a.knockedOut || a.state === 'surrender' || a.state === 'flee')) return { won: true, t, low }; }
  return { won: false, t: down || t, low };
}
test("a fight of the first act can be won with bare fists and lost by standing there; the last act's is another matter", () => {
  const idle = brawl('easy', 0), idleHard = brawl('hard', 0), easy = brawl('easy', 0.6), hard = brawl('hard', 0.6);
  assert.ok(!idle.won && idle.t > 12 && idle.t < 45, `he lasts ${idle.t.toFixed(1)} s with his hands in his pockets`); assert.ok(idleHard.t < idle.t * 0.7); assert.ok(easy.won && easy.low > 40, 'fists win'); assert.ok(!hard.won || hard.low < easy.low);
});

test('a firefight of the story is not begun with an empty gun: loaded, three loads to spare, and what he has more of stays', () => {
  const r = rig('char.teddy_arce', { armed: false }), inv = () => r.g.inv.ensure('char.teddy_arce'), hud = () => r.g.hud()!;
  r.g.beginCombatObjective({ id: 'a', mode: 'firefight', weapons: ['weapon.service'], targets: [{ archetype: 'npc.stickup_man', count: 1 }] } as never, [6, 0, 0]);
  assert.equal(hud().loaded, 6); assert.equal(hud().reserve, 18);
  inv().loaded.set('weapon.service', 1); r.g.inv.give('char.teddy_arce', 'item.ammo_38', 20); r.g.beginCombatObjective({ id: 'b', mode: 'firefight', weapons: ['weapon.service'], targets: [{ archetype: 'npc.stickup_man', count: 1 }] } as never, [6, 0, 0]);
  assert.equal(hud().loaded, 6); assert.equal(hud().reserve, 38);
});

test('men with marked places start there (M2\'s movers by the armchair); on top of the player, or on another floor, they do not', () => {
  const at = (spots: [number, number, number][]) => { const r = rig(); r.g.beginCombatObjective({ id: 'o4b', mode: 'melee', targets: [{ archetype: 'npc.prentiss_mover', count: 2 }], spots }, [0, 0, 0], 0); return [...r.g.ai.agents.values()].map((a) => [a.pos[0], a.pos[2]]); };
  assert.deepEqual(at([[4, 0, 6], [5.5, 0, 6]]), [[4, 6], [5.5, 6]]);
  for (const bad of [[[0.5, 0, 0], [5.5, 0, 6]], [[4, 9, 6], [5.5, 9, 6]], [[4, 0, 6]]] as [number, number, number][][]) { const q = at(bad); assert.equal(q.length, 2); assert.notDeepEqual(q[1], [5.5, 6]); }
});

test('the crew\'s stray shots do not kill the scene\'s own man; the player\'s do', () => {
  const r = rig(), hp = () => r.g.healthSys.state('char.y')?.hp ?? 0; r.g.bindCast('char.y', { pos: () => [1, 0, 1], yaw: () => 0 }); const full = hp();
  r.g.beginCombatObjective({ id: 'v', mode: 'firefight', targets: [{ archetype: 'npc.stickup_man', count: 2 }] } as never, [6, 0, 0]); const foe = [...r.g.ai.agents.keys()][0], hit = (source: string) => (r.g as unknown as { applyDamage(i: string, d: object): unknown }).applyDamage('char.y', { amount: 20, type: 'bullet', region: 'torso', source });
  hit(foe); assert.equal(hp(), full); hit('player'); assert.ok(hp() < full); const now = hp(); r.g.endCombatObjective(); hit(foe); assert.ok(hp() < now, 'only while the fight is on');
});

test('two men in a gap between counters: neither steps up onto one to make room for the other, and they still get to him', () => {
  const r = rig(), box = (x: number) => Math.abs(x) > 0.8 && Math.abs(x) < 1.8, top = 0.7; // counters 0.7 m high left and right of a way 1.6 m wide
  r.g.bindWorld({ ground: () => 0, ray: (o: number[], d: number[], max: number) => { if (d[1] < -0.9) { const h = box(o[0]) && o[1] >= top ? top : 0, t = o[1] - h; return t <= max ? { t, normal: [0, 1, 0], solid: true } : null; } return null; } } as never);
  r.g.beginCombatObjective({ id: 'c', mode: 'melee', targets: [{ archetype: 'npc.carrier_muscle', count: 2 }], level: 'hard' } as never, [0, 0, 0]);
  const men = [...r.g.ai.agents.values()]; assert.equal(men.length, 2); men.forEach((a, k) => { a.pos = [k * 0.3, 0, -5 - k * 0.2]; a.state = 'charge'; }); let high = 0, near = 9;
  for (let i = 0; i < 240; i++) { r.step(1 / 30); for (const a of men) { high = Math.max(high, a.pos[1]); near = Math.min(near, Math.hypot(a.pos[0], a.pos[2])); } }
  assert.ok(high < 0.1, `up at ${high} m`); assert.ok(near < 1.8, `nearest ${near} m`);
});

test('a hold-up man does not stand there for good: after twenty seconds of nothing he comes or shoots; in M1, where it is learned, he waits a little longer; blows at the air shorten it', () => {
  const stand = (o: object, s = 8) => { const r = rig(); r.g.inv.ensure('char.teddy_arce').items.clear(); r.g.beginCombatObjective({ ...M1_STICKUP, ...o } as never, [0, 0, 0], 0); const a = [...r.g.ai.agents.values()][0]; let shots = 0; r.g.on('shot', (e) => { if (e.shooter === a.id) shots++; }); r.step(14); assert.ok(a.holdUp, 'not before'); assert.equal(shots, 0); r.step(s); return a; };
  assert.equal(stand({ tutorial: undefined }).holdUp, false); assert.ok(stand({ tutorial: 'melee + disarm' }).holdUp); assert.equal(stand({ tutorial: 'melee + disarm' }, 12).holdUp, false, 'and there 24 s, 14 after he has said so');
  const r = rig(); r.g.inv.ensure('char.teddy_arce').items.clear(); r.g.beginCombatObjective(M1_STICKUP, [0, 0, 0], 0); const a = [...r.g.ai.agents.values()][0]; r.step(1); a.pos[2] = -4; const was = a.patience!; r.g.meleeAttack('light'); r.step(1); assert.ok(was - a.patience! > 5, `${was} to ${a.patience}`);
  let down = false; r.g.on('wasted', () => { down = true; }); r.step(90); assert.ok(down, 'and who does nothing at all goes down in the end');
});
