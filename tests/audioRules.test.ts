import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
import { Dispatch } from '../src/audio/world/dispatch'; import { Hush, HUSH_S, smallTalk } from '../src/audio/world/hush'; import { CrowdReactions } from '../src/audio/world/crowdReactions'; import { Wonders } from '../src/audio/world/wonders'; import { cardPlan, CARD_S } from '../src/audio/world/card'; import { runAudioTimers } from '../src/audio/world/ambience'; import { fearSpeaker } from '../src/audio/dialogue/voiceKey';
let seed = 5; const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rng = { next, range: (a: number, b: number) => a + (b - a) * next(), bi: () => next() * 2 - 1 };
const bus = () => { const on: Record<string, ((e: any) => void)[]> = {}; return { on: (t: string, cb: (e: any) => void) => void (on[t] ??= []).push(cb), emit: (t: string, e: unknown) => { for (const f of on[t] ?? []) f(e); } }; };
const env = () => ({ live: true, rng, interior: null as string | null, interiorId: null as string | null, ctx: { currentTime: 0, sampleRate: 100, createBuffer: (_c: number, n: number) => ({ duration: n / 100, getChannelData: () => new Float32Array(n) }) }, vm: { speaking: () => false, listener: { position: [0, 1.6, 0] } } });
function radio() { const e = env(), said: string[] = [], d = new Dispatch(e as never, {} as never, () => {}, () => {}, () => 'Thirty-Fourth Street and Eighth Avenue', ''), g = bus(); (d as any).pools = { police_radio: [{ context: 'idle', emotion: 'wry', text: 'Any word on overtime?' }, { context: 'idle', emotion: 'flat', text: 'Out for coffee.' }, { context: 'vague', emotion: 'wry', text: 'A guy.' }, { context: 'echo_garden_runaway', emotion: 'wry', text: 'That horse.' }] }; (d as any).transmit = async (l: { text: string }) => { said.push(l.text); }; d.bindGameplay(g); return { e, d, g, said }; }
test('no jokes on the band for five minutes after a shot or a blow; a jam or a blocked punch is no violence', () => {
  const { e, d, g } = radio(), jokes = () => { let n = 0; for (let i = 0; i < 40; i++) { (d as any).queue = []; d.sayPool('police_radio', 'idle', null); if (/overtime/.test((d as any).queue[0].text)) n++; } return n; };
  assert.ok(jokes() > 5); g.emit('shot', { jammed: true }); g.emit('hit', { blocked: true }); assert.ok(jokes() > 5);
  for (const [t, ev] of [['shot', {}], ['hit', { melee: 'jab' }]] as const) { g.emit(t, ev); assert.equal(jokes(), 0); assert.equal(d.sayPool('police_radio', 'vague', null), false); e.ctx.currentTime += 299; assert.equal(jokes(), 0); e.ctx.currentTime += 2; assert.ok(jokes() > 5); }
});
test('a side quest comes back over the radio once, within a day, never in trouble or after violence', async () => {
  const { e, d, g, said } = radio(), run = async (s: number) => { for (let i = 0; i < s; i += 5) { e.ctx.currentTime += 5; d.update(); if (i % 100 === 0) await Promise.resolve(); } await new Promise((r) => setTimeout(r, 1)); };
  d.questDone('mission.side_nobody'); await run(3000); assert.deepEqual(said, []);
  d.questDone('mission.side_garden_runaway'); d.setHeat(2); await run(1600); assert.deepEqual(said.filter((x) => /horse/.test(x)), []); (d as any).tier = 0; g.emit('shot', {}); await run(290); assert.ok(!said.some((x) => /horse/.test(x))); await run(60); assert.equal(said.filter((x) => /horse/.test(x)).length, 1); await run(6000); assert.equal(said.filter((x) => /horse/.test(x)).length, 1);
});
test('two minutes without small talk within 30 m of a shot or a blow; what people say about it stays', () => {
  let t = 0; const h = new Hush(() => t), g = bus(); h.bindGameplay(g); g.emit('shot', { jammed: true, origin: [0, 0, 0] }); g.emit('hit', { blocked: true, from: [0, 0, 0] }); assert.ok(!h.quiet(0, 0));
  g.emit('hit', { melee: 'cross', from: [10, 0, 0], point: null }); assert.ok(h.quiet(30, 0)); assert.ok(!h.quiet(45, 0)); t = HUSH_S - 1; assert.ok(h.quiet(10, 0)); g.emit('shot', { origin: [11, 1, 0] }); t = HUSH_S + 5; assert.ok(h.quiet(10, 0)); t += HUSH_S; assert.ok(!h.quiet(10, 0));
  for (let i = 0; i < 100; i++) h.mark(i * 50, 0); assert.ok((h as any).at.length <= 24);
  assert.ok(smallTalk('shops', 'dispatcher.bruised')); assert.ok(smallTalk('barks.vendor_calls', 'hot_dog')); assert.ok(smallTalk('office', 'idle')); for (const c of ['shot', 'gun', 'punch', 'body', 'fear', 'collision', 'bad_driving', 'lobby.after', 'wanted']) assert.ok(!smallTalk('office', c), c);
});
const crowd = (woman: boolean | null) => { const e = env() as any, said: string[] = [], c = new CrowdReactions(e as never, () => null, async (pool, ctx, _at, _em, who) => { said.push(`${pool}:${ctx}${who ? `:${who}` : ''}`); return true; }, ''), s = bus(); e.oneShot = (f: string) => { said.push(f); return {}; }; c.womanOf = () => woman; c.bindSim(s); const react = (id: number, act: string) => { s.emit('pedReacts', { id, act, x: 5, z: 0 }); s.emit('pedGreets', { id, pool: 'barks.office', context: 'shot', x: 5, z: 0, react: true }); e.ctx.currentTime += 1; runAudioTimers(e.ctx as never); }; return { said, react, s }; };
test('a scream or a line, not both; in the voice of who it is; nobody known, no scream', async () => {
  for (const [w, want] of [[true, ['voice.scream.woman', 'office:shot']], [false, ['voice.scream.man', 'office:shot']], [null, ['office:shot', 'office:shot']]] as const) { const c = crowd(w); c.react(1, 'scream'); c.react(2, 'scream'); await new Promise((r) => setTimeout(r, 1)); assert.deepEqual(c.said, want); }
});
test('frightened people indoors: the line of a guest or of the staff as sim says', async () => {
  const c = crowd(null); c.s.emit('pedGreets', { id: 3, pool: 'barks.indoor_fear', context: 'lobby.gun', who: 'staff', x: 3, z: 0 }); c.s.emit('pedGreets', { id: 4, pool: 'barks.indoor_fear', context: 'bar.after', x: 3, z: 0 }); assert.deepEqual(c.said, ['indoor_fear:lobby.gun:staff', 'indoor_fear:bar.after:guest']); assert.equal(fearSpeaker('bar.gun', 'staff'), 'npc.indoors.bar_staff');
  const f = 'public/content/barks/indoor_fear.json'; if (existsSync(f)) for (const l of JSON.parse(readFileSync(f, 'utf8')).lines) assert.match(fearSpeaker(l.context, l.who), /^npc\.indoors\.(lobby|bar|diner|shop|ward|station)_(staff|guest)$/);
});
test('the pay phone rings until it is lifted, or until the scene ends', () => {
  for (const how of ['pickUp', 'end']) {
    const e = env() as any, rung: string[] = [], said: string[] = []; e.geo = { intersections: [] }; e.bank = { groupsLoaded: new Set(['interior', 'wonders']) }; e.oneShot = (f: string) => { rung.push(f); return { stop() {} }; }; const w = new Wonders(e as never), s = Object.assign(bus(), { ready: [] as string[], sceneReady(id: string) { this.ready.push(id); } }); w.bindSim(s, (t) => void said.push(t)); assert.deepEqual(s.ready, ['wonder.bronze_smiths']);
    const ev = (o: object) => s.emit('scene', { id: 'wonder.pay_phone', x: 1, z: 1, ...o }), run = (n: number) => { for (let i = 0; i < n; i++) { e.ctx.currentTime += 1; runAudioTimers(e.ctx as never); } };
    ev({ phase: 'cue', cue: 'ring' }); run(65); assert.equal(rung.filter((x) => x === 'phone.ring').length, 11); ev(how === 'end' ? { phase: 'end' } : { phase: 'cue', cue: 'pickUp' }); ev({ phase: 'cue', cue: 'line', line: 'Hello?' }); run(60); assert.equal(rung.filter((x) => x === 'phone.ring').length, 11); assert.deepEqual(said, ['Hello?']);
  }
});
test('under the black card: 95 s of street, no two alike in a row, no long silence, the same each time', () => {
  for (let s = 1; s < 200; s++) { const p = cardPlan(s); assert.ok(p[0].t >= 3 && p[p.length - 1].t < CARD_S); for (let i = 1; i < p.length; i++) { const d = p[i].t - p[i - 1].t; assert.ok(d > 0.4 && d < 16, `${s} ${d}`); if (d > 1) assert.notEqual(p[i].kind, p[i - 1].kind); } assert.deepEqual(p, cardPlan(s)); }
});
