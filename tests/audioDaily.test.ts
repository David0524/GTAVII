import test from 'node:test'; import assert from 'node:assert/strict';
import { worksHere } from '../src/audio/world/roomTone';
import { dayPart } from '../src/audio/world/dayPart'; import { Vendors } from '../src/audio/world/vendors'; import { CrowdReactions } from '../src/audio/world/crowdReactions'; import { runAudioTimers } from '../src/audio/world/ambience'; import { roleSpeaker } from '../src/audio/dialogue/voiceKey';
const world = (o: { rain?: number; power?: string; hour?: number }) => { const said: string[] = [], env = { live: true, weather: { rain: o.rain ?? 0 }, power: () => o.power ?? 'on', clock: { hour: o.hour ?? 14, minutes: (o.hour ?? 14) * 60 }, rng: { next: () => 0.4, range: (a: number) => a }, ctx: { currentTime: 100 }, vm: { listener: { position: [0, 1.6, 0] } }, bank: { groupsLoaded: new Set(['vendors']) }, oneShot() {} }; return { env, said }; };
const has = (re: RegExp, said: string[]) => async (pool: string, context: string, _at: unknown, emotions?: readonly string[]) => { if (!re.test(`${pool}:${context}`)) return false; said.push(`${pool}:${context}${emotions ? ':mood' : ''}`); return true; };
const sim = () => { const on: Record<string, ((e: any) => void)[]> = {}; return { on: (t: string, cb: (e: any) => void) => void (on[t] ??= []).push(cb), emit: (t: string, e: unknown) => { for (const f of on[t] ?? []) f(e); } }; };
const rest = () => new Promise((r) => setTimeout(r, 5));
test('the part of the day: blackout over rain over the first hour', () => {
  const e = { power: 'on', rain: 0, minutes: 500, openedAt: 480 as number | null };
  assert.equal(dayPart(e), 'morning'); assert.equal(dayPart({ ...e, minutes: 541 }), null); assert.equal(dayPart({ ...e, openedAt: null }), null); assert.equal(dayPart({ ...e, rain: 0.5 }), 'rain'); assert.equal(dayPart({ ...e, rain: 0.5, power: 'off' }), 'blackout'); assert.equal(dayPart({ ...e, minutes: 10, openedAt: 1430 }), 'morning', 'over midnight');
});
test('a vendor calls about the rain, the lights and his first hour, and falls back to his usual call', async () => {
  const call = async (o: Parameters<typeof world>[0], lines: RegExp, opened = false) => { const w = world(o), s = sim(), v = new Vendors(w.env as never, has(lines, w.said) as never); v.bindSim(s as never); s.emit('vendorSpawned', { id: 'a', kind: 'hot_dog', x: 3, z: 0, cart: null }); if (opened) s.emit('vendorOpened', { id: 'a' }); s.emit('vendorCall', { id: 'a', kind: 'hot_dog' }); await rest(); return w.said; };
  assert.deepEqual(await call({}, /./), ['vendor_calls:hot_dog']); assert.deepEqual(await call({ rain: 0.6 }, /./), ['daily_change:hot_dog.rain']); assert.deepEqual(await call({ power: 'off' }, /./), ['daily_change:hot_dog.blackout']); assert.deepEqual(await call({ rain: 0.6 }, /vendor_calls/), ['vendor_calls:hot_dog']);
  const w = world({ hour: 9 }); w.env.rng.next = () => 0.9; const s = sim(), v = new Vendors(w.env as never, has(/./, w.said) as never); v.bindSim(s as never); s.emit('vendorSpawned', { id: 'a', kind: 'fruit_stand', x: 3, z: 0, cart: null }); s.emit('vendorOpened', { id: 'a' }); s.emit('vendorCall', { id: 'a' }); await rest(); assert.deepEqual(w.said, ['daily_change:fruit_stand.morning']);
});
test('packing up: sold out, once, and not when rain is what shuts him', async () => {
  for (const rain of [0, 0.6]) { const w = world({ rain }), s = Object.assign(sim(), { vendorViews: [{ id: 'a', kind: 'hot_dog', state: 'open', cartX: 3, cartZ: 0, open: true }] }), v = new Vendors(w.env as never, has(/daily/, w.said) as never); v.bindSim(s as never); s.emit('vendorSpawned', { id: 'a', kind: 'hot_dog', x: 3, z: 0, cart: null });
    const step = () => (v as unknown as { syncViews(dt: number): void }).syncViews(0.1); step(); s.vendorViews[0].state = 'closing'; step(); step(); await rest(); assert.deepEqual(w.said, rain ? [] : ['daily_change:hot_dog.sold_out']); }
});
test('bumps after ten at night, a gun in hand, and a counterman in the dark', async () => {
  const run = async (o: Parameters<typeof world>[0], lines: RegExp, type: string, e: object) => { const w = world(o), s = sim(), c = new CrowdReactions(w.env as never, () => null, has(lines, w.said) as never, ''); (c as unknown as { poolOf: Map<string, Promise<string>> }).poolOf.set('npc.x', Promise.resolve('office')); c.bindSim(s as never); s.emit(type, { x: 2, z: 0, ...e }); await rest(); return w.said; };
  const bump = { kind: 'brush', response: 'angry', archetype: 'npc.x', byPlayer: true };
  assert.deepEqual(await run({ hour: 23 }, /./, 'pedBumped', bump), ['office:collision_night']); assert.deepEqual(await run({ hour: 23 }, /collision$/, 'pedBumped', bump), ['office:collision:mood']); assert.deepEqual(await run({ hour: 14 }, /./, 'pedBumped', bump), ['office:collision:mood']);
  assert.deepEqual(await run({}, /:fear/, 'pedGreets', { pool: 'barks.office', context: 'gun' }), ['office:fear']);
  assert.deepEqual(await run({ power: 'off' }, /./, 'pedGreets', { pool: 'barks.shops', context: 'counterman.greet' }), ['daily_change:counterman.blackout']); assert.deepEqual(await run({ power: 'off' }, /./, 'pedGreets', { pool: 'barks.shops', context: 'counterman.wanted' }), ['shops:counterman.wanted']);
});
test('each role has its own voice, a vendor the one he calls with', () => { assert.equal(roleSpeaker('hot_dog.rain'), 'npc.vendor_calls'); assert.equal(roleSpeaker('waitress.rain'), 'npc.occupant.waitress'); });
test('a shot: three people shout, not ten; the next lot three seconds later; from the passers-by if their own pool has no words', async () => {
  const w = world({}), s = sim(), c = new CrowdReactions(w.env as never, () => null, has(/passerby:shot/, w.said) as never, ''); c.bindSim(s as never); const shot = () => { for (let i = 0; i < 10; i++) s.emit('pedGreets', { pool: 'barks.office', context: 'shot', x: 10 + i, z: 0, react: true }); };
  shot(); w.env.ctx.currentTime += 1; runAudioTimers(w.env.ctx as never); await rest(); assert.equal(w.said.length, 3); shot(); w.env.ctx.currentTime += 1; runAudioTimers(w.env.ctx as never); await rest(); assert.equal(w.said.length, 3);
  w.env.ctx.currentTime += 3; shot(); w.env.ctx.currentTime += 1; runAudioTimers(w.env.ctx as never); await rest(); assert.equal(w.said.length, 6);
});
test('who works in a room: staff_ roles and the plain trades, not the public', () => { for (const r of ['staff_register', 'counterman', 'cook', 'barber', 'bartender']) assert.ok(worksHere(r), r); for (const r of ['public_patron', 'customer', 'customer_counter', 'customer_booth', 'resident_1']) assert.ok(!worksHere(r), r); });
