/** First-hour playthrough: "nobody tells them where to stand". Every step that asks for a person or a thing marks it while it waits, and near by it has a key. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MissionRuntime, normalizeSide, thingLabel, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { Places } from '../src/mission/places';
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), C = 'content';
const defs = fs.readdirSync(`${C}/missions`).filter((f) => f.endsWith('.json')).map((f) => read(`${C}/missions/${f}`) as MissionDef).filter((d) => d?.objectives);
const staging = new Map((read(`${C}/scene_staging.json`).scenes as { mission: string; objective: string; mode?: string; people?: { who: string; if?: string }[] }[]).map((x) => [`${x.mission}#${x.objective}`, x]));
const interiors = read(`${C}/interiors.json`).interiors, placeRecs = new Map((read(`${C}/places.json`).places as { id: string }[]).map((p) => [p.id, p]));
/** steps in which nothing waits for him, and why */
const NONE: Record<string, string> = JSON.parse(fs.readFileSync('tests/fixtures/steps_without_a_mark.json', 'utf8'));
async function step(def: MissionDef, i: number) {
  const m = normalizeSide({ ...def, objectives: def.objectives.map((x) => ({ ...x, if: undefined, when: undefined, requireNoHeat: undefined })) } as never) as MissionDef, o = m.objectives[i], s = staging.get(`${m.id}#${o.id}`) as { place?: string } | undefined;
  const room = [o.place, o.marker, o.at, o.to, s?.place].find((r) => r?.startsWith('interior.')), st: NarrativeState = { act: 1, flags: Object.fromEntries((staging.get(`${m.id}#${o.id}`)?.people ?? []).filter((q) => q.if && !q.if.startsWith('!')).slice(0, 1).map((q) => [q.if!, true])), missions: {}, relationships: {} }, here = new Set<string>(); let said = 0;
  const p = { x: 0, y: 0, z: 0, lead: o.character ?? m.playAs ?? 'char.teddy_arce', inCar: false, interior: room ? 'hero' : null, ...(room ? { where: { ids: [room, room, o.room ?? 'hall'], units: [room] } } : {}) }, at = { x: 8, y: 0, z: 0 };
  const host = { player: () => p, clock: () => ({ minutes: 240, date: '1974-06-21' }), state: () => st, loadDialogue: async (s: string) => { const f = `${C}/dialogue/${s.replace(/^dlg\./, '')}.json`; return fs.existsSync(f) ? read(f) : { lines: [{ id: 'l', speaker: 'char.x', text: 'x' }] }; }, say: async () => { said++; await new Promise(() => {}); }, choose: () => new Promise(() => {}), objective() {}, notify() {}, discover() {}, missionEnd() {}, addMoney() {},
    switchLead: async () => true, room: () => ({ x: 0, z: 0, exact: true }), staging: (a: string, b: string) => staging.get(`${a}#${b}`) ?? null, stage: (people: { who: string }[]) => { for (const q of people) here.add(q.who); return () => {}; }, stagedAt: (w: string) => (here.has(w) ? at : null), companion: (w: string) => { here.add(w); return () => {}; },
    deskSpot: () => at, deskAt: () => at, markSpot: () => at, cellSpot: () => at, nearestPhone: () => at, inPicture: () => true, nameOf: (w: string) => w.replace(/^\w+\./, ''), askWait: () => new Promise(() => {}), waitTo() {}, missionVehicle: () => ({ ...at, state: 'ok' }), placeMissionVehicle: () => 'car', photoBegin: () => true, photoState: () => null } as unknown as MissionHost;
  const places = new Places([] as never, new Map(), new Map()); (places as unknown as { resolve(): unknown }).resolve = () => ({ x: 0, z: 0, name: '' });
  const rt = new MissionRuntime(host, places, new Map([[m.id, m]]), interiors, placeRecs as never); rt.begin(m, i); if (!room && rt.roomWanted) Object.assign(p, { interior: 'hero', where: { ids: [rt.roomWanted, rt.roomWanted, 'hall'], units: [rt.roomWanted] } }); for (let k = 0; k < 6; k++) { rt.update(0.5); await new Promise((r) => setImmediate(r)); }
  return { mark: rt.wantsMark, began: said > 0 || !!rt.active?.busy, rt, said: () => said };
}
test('every step that asks for somebody or something marks it, with a key where a key begins it', async () => {
  const warn = console.warn; console.warn = () => {}; const bad: string[] = [], used = new Set<string>(); let n = 0;
  for (const def of defs) for (const [i, o] of def.objectives.entries()) {
    const id = `${def.id}#${o.id}`; if (!(o.type === 'dialogue' || o.type === 'photo' || o.type === 'enter_vehicle' || o.use || (o.type === 'wait' && /desk/i.test(o.text ?? '')))) continue; n++;
    const r = await step(def, i), own = o.type === 'photo' || o.type === 'enter_vehicle' || !!o.use || /\b(phone booth|payphone)\b/i.test(o.text ?? '') || !!o.room || !!r.rt.cellWanted; // (its key, or the camera, is there already; or he is behind a door)
    if (r.mark && (r.mark.key || own) && r.mark.label.length > 2) { if (r.mark.key) { assert.ok(r.rt.talkNow()); } continue; }
    if (NONE[id]) { used.add(id); continue; } bad.push(`${id} "${o.text}": ${r.mark ? 'a mark without a key' : r.began ? 'begins by itself, nothing marked' : 'waits, and nothing says for what'}`);
  }
  console.warn = warn; if (process.env.LIST) console.log(bad.join('\n')); assert.ok(n > 150); assert.deepEqual(bad, []); assert.deepEqual(Object.keys(NONE).filter((k) => !used.has(k)), [], 'has a mark now: take it off the list');
});
test('what stands on the key for a thing', () => {
  assert.equal(thingLabel('Answer the desk phone'), 'Answer the desk phone'); assert.equal(thingLabel('Use the desk to wait for 11 p.m.'), 'Use the desk'); assert.equal(thingLabel("Take Lisle's call in the office"), "Take Lisle's call"); assert.equal(thingLabel('Watch the lobby until 2 a.m.'), 'Watch the lobby');
});
