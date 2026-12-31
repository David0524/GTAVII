import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { HEROES, RECIPES, recipeFor } from '../src/audio/world/roomRecipes'; import { INTERIORS } from '../src/audio/acoustics/canyon'; import { smallTalk } from '../src/audio/world/hush'; import { CrowdReactions } from '../src/audio/world/crowdReactions';
const bank = readFileSync('src/audio/assets/bank.ts', 'utf8'), fams = new Set([...bank.matchAll(/'([a-z]+(?:\.[a-z_A-Z0-9]+)*)'/g)].map((m) => m[1]));
test('every sound a room asks for is one we bake, and every room echoes like a room we know', () => {
  for (const [id, r] of [...Object.entries(RECIPES), ...Object.entries(HEROES)]) { for (const e of r.events ?? []) assert.ok(fams.has(e[0]), `${id}: ${e[0]}`); if (r.reverb) assert.ok(INTERIORS[r.reverb], `${id}: ${r.reverb}`); }
});
test('every room one can walk into has a sound of its own', () => {
  const f = 'public/content/interiors.json'; if (!existsSync(f)) return; const d = JSON.parse(readFileSync(f, 'utf8')), all = (Array.isArray(d) ? d : d.interiors) as { id: string; kind: string }[]; assert.ok(all.length > 40);
  for (const i of all) assert.ok(recipeFor(null, i.id) || i.kind === 'subway', i.id);
});
test('nobody is in the closed beauty shop or the shaft: no till, no talk, no doors', () => {
  for (const id of ['beauty_shop', 'corwin_elevator_shaft', 'passage_33rd']) { const r = HEROES[`interior.${id}`]; assert.ok(!r.layers.some((l) => l.t === 'walla'), id); for (const e of r.events ?? []) assert.match(e[0], /^(drip|impact\.metal)$/); }
});
test('a doorman calls what fits his house, does not take a turn from others, and is quiet after a shot', async () => {
  const said: string[] = [], on: Record<string, (e: any) => void> = {}, e = { live: true, rng: { next: () => 0.5, range: (a: number) => a }, ctx: { currentTime: 0 }, vm: { listener: { position: [0, 0, 0] } }, oneShot: () => null };
  const c = new CrowdReactions(e as never, () => null, async (p, x, _a, _m, who) => { said.push(`${p}:${x}:${who ?? ''}`); return true; }, ''); c.bindSim({ on: (t, cb) => { on[t] = cb; } });
  const call = (house: string, x = 5) => on.pedGreets({ id: 9, pool: 'barks.door_calls', context: 'pass', house, who: 'player', x, z: 0 });
  call('movie'); on.pedGreets({ id: 10, pool: 'barks.office', context: 'greet', x: 3, z: 0 }); call('gogo'); e.ctx.currentTime = 6; call('gogo'); e.ctx.currentTime = 12; call('gogo', 60); await new Promise((r) => setTimeout(r, 1));
  assert.deepEqual(said, ['door_calls:pass:movie', 'office:greet:', 'door_calls:pass:gogo']); assert.equal(c.stats.doors, 2); assert.ok(smallTalk('door_calls', 'pass'));
  const f = 'public/content/barks/door_calls.json'; if (existsSync(f)) { const L = JSON.parse(readFileSync(f, 'utf8')).lines; for (const h of ['movie', 'gogo']) assert.ok(L.filter((l: any) => l.house === h && l.context === 'pass').length >= 5); }
});
test('who works in a room is heard: the sim\'s staff_teller finds the teller\'s lines, and the general ones', async () => {
  const { recordedAs, voiceKey } = await import('../src/audio/dialogue/voiceKey'); assert.deepEqual(recordedAs('npc.occupant.staff_teller'), ['npc.occupant.staff_teller', 'npc.occupant.teller', 'npc.service', 'npc.passerby']); assert.deepEqual(recordedAs('char.nick_varelas'), ['char.nick_varelas']);
  const M = 'public/audio/voice_kokoro/manifest.json'; if (!existsSync(M)) return; const files = JSON.parse(readFileSync(M, 'utf8')).files, L = JSON.parse(readFileSync('public/content/barks/shops.json', 'utf8')).lines.filter((l: any) => /^bartender\./.test(l.context));
  if (Object.values<any>(files).some((f) => f.speaker === 'npc.occupant.bartender')) assert.ok(L.some((l: any) => recordedAs('npc.occupant.staff_bartender').some((s) => files[voiceKey(s, l.emotion ?? 'neutral', l.text)])));
});
test('the man one follows is heard by his shoes up to 70 m, and only once', async () => {
  const { Footsteps } = await import('../src/audio/world/footsteps'); const shots: any[] = []; const env = { live: true, interior: null, cover: 0, q: { name: 'high' }, weather: { wet: 0 }, peds: {}, vm: { listener: { position: [0, 1.6, 0] } }, geo: { inPark: () => false, nearestStreet: () => null }, oneShot: (f: string, o: any) => { shots.push([f, o]); return null; } };
  const F = new Footsteps(env as never, []); let x = 30; F.followed = () => ({ id: 7, x, z: 0, speed: 1.3 }); const walk = (s: number) => { shots.length = 0; for (let i = 0; i < s * 60; i++) F.update(1 / 60, [{ id: 7, x, y: 0, z: 0, speed: 1.3 }]); return shots.length; };
  const n = walk(10), g30 = shots[0][1].gain; assert.ok(n > 22 && n < 34, `${n}`); assert.ok(shots.every((q) => q[1].category === 'crowd')); x = 10; walk(4); assert.ok(shots.every((q) => q[1].category === 'crowd'), 'not also as a passer-by'); x = 64; walk(4); assert.ok(shots[0][1].gain < g30); x = 75; assert.equal(walk(4), 0);
});
