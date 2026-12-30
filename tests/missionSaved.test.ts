import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

// Playtest: quit during M1, press Continue, and the story was gone. The save said 'active', nothing ran it, and only an
// 'available' mission can begin.
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const placeRecs = new Map((read('content/places.json').places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(read('public/data/streets.json'), placeRecs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const m1 = read('content/missions/dusk_on_broadway.json') as MissionDef;
const make = (missions: Record<string, string>, minutes = 23 * 60, defs = [m1]) => {
  const st = { act: 1, flags: {}, missions, relationships: {} } as NarrativeState, text: (string | null)[] = [];
  const host: MissionHost = {
    player: () => ({ x: 900, z: 900, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes, date: '1974-06-21' }), state: () => st, waitTo: () => {},
    loadDialogue: async () => null, say: async () => {}, choose: async () => '0', objective: (o) => { text.push(o?.text ?? null); }, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {},
  };
  return { st, text, rt: new MissionRuntime(host, places, new Map(defs.map((m) => [m.id, m])), read('content/interiors.json').interiors, placeRecs) };
};
const escort = m1.objectives.findIndex((o) => o.type === 'escort');

test('a save made in M1 goes on at its objective, even past the hours it may start in', () => {
  const a = make({}); a.rt.begin(m1, escort); a.rt.active!.t = 12;
  const saved = structuredClone(a.rt.capture()), state = structuredClone(a.st.missions);
  const b = make(state); b.rt.loaded(saved); b.rt.update(1);
  assert.equal(b.rt.active?.def.id, m1.id); assert.equal(b.rt.active?.idx, escort); assert.equal(b.rt.active?.t, 12);
});

test('an older save, with no word of the objective, starts the mission again', () => {
  const b = make({ [m1.id]: 'active' }); b.rt.loaded(null); b.rt.update(1);
  assert.equal(b.rt.active?.def.id, m1.id); assert.equal(b.rt.active?.idx, 0);
});

test('loading a free-play save during a mission drops the mission and leaves the save as it was', () => {
  const b = make({}); b.rt.begin(m1, escort);
  b.st.missions = { [m1.id]: 'done' }; b.rt.loaded(null); b.rt.update(1);
  assert.equal(b.rt.active, null); assert.equal(b.st.missions[m1.id], 'done'); assert.equal(b.rt.capture(), null);
});

test('a side piece saved half way is offered again, not resumed', () => {
  const side = { ...m1, id: 'mission.side_x', kind: 'side' } as MissionDef;
  const b = make({ [side.id]: 'active' }, 23 * 60, [side]); b.rt.loaded(null); b.rt.update(1);
  assert.equal(b.rt.active, null); assert.notEqual(b.st.missions[side.id], 'active');
});

test('the walk goes on to the corner it had reached, not back to the first', () => {
  const a = make({}); a.rt.begin(m1, escort); a.rt.active!.leg = 3;
  const b = make({ [m1.id]: 'active' }); b.rt.loaded(a.rt.capture()); b.rt.update(1);
  assert.equal(b.rt.active?.leg, 3);
});

test('every objective of M1 and M2 comes back as itself', () => {
  const m2 = fs.readdirSync('content/missions').map((f) => read('content/missions/' + f) as MissionDef).find((m) => m.id === 'mission.night_desk')!;
  for (const m of [m1, m2]) m.objectives.forEach((o, i) => {
    const a = make({}, 23 * 60, [m]); a.rt.begin(m, i); const at = a.rt.active!.idx, saved = structuredClone(a.rt.capture());
    const b = make(structuredClone(a.st.missions), 23 * 60, [m]); b.rt.loaded(saved); b.rt.update(1);
    assert.equal(b.rt.active?.def.id, m.id, `${m.id} ${o.id}`); assert.equal(b.rt.active?.idx, at, `${m.id} ${o.id}`);
  });
});

test('a street encounter does not get in before the loaded story job, and one that did steps back for it (M24: Continue, and the story was gone)', () => {
  const purse = read('content/side/purse_snatch.json') as MissionDef, a = make({}); a.rt.begin(m1, escort); const saved = structuredClone(a.rt.capture()), state = structuredClone(a.st.missions);
  const b = make({ ...state }, 23 * 60, [m1, purse]); b.rt.loaded(saved); assert.equal(b.rt.beginTriggered(purse.id, { x: 900, z: 900 }), false); b.rt.update(1); assert.equal(b.rt.active?.def.id, m1.id); assert.equal(b.rt.active?.idx, escort);
  const c = make({ ...state }, 23 * 60, [m1, purse]); c.rt.loaded(saved); c.rt.begin(purse); for (let i = 0; i < 4; i++) c.rt.update(1); assert.equal(c.rt.active?.def.id, m1.id); assert.equal(c.rt.active?.idx, escort); assert.notEqual(c.st.missions[purse.id], 'active');
});

test('a side story whose place is not built yet (blockedOn) is not offered, and no trigger begins it either', () => {
  const side = { id: 'mission.side_x', kind: 'side', title: 'X', start: { type: 'auto', at: 'loc.flatiron_prow' }, objectives: [{ id: 'o1', type: 'wait', seconds: 5, text: 'x' }] } as unknown as MissionDef;
  const a = make({}, 720, [side]), b = make({}, 720, [{ ...side, blockedOn: ['prop.freight_train'] } as MissionDef]);
  assert.equal(a.rt.status(side.id), 'available'); assert.equal(b.rt.status(side.id), 'locked');
  assert.equal(b.rt.beginTriggered(side.id, { x: 0, z: 0 }), false); assert.equal(b.rt.active, null); assert.equal(a.rt.beginTriggered(side.id, { x: 0, z: 0 }), true);
});

test('the map and the notebook are told where the open jobs of the story begin; a giver who waits in a room is marked at its door', () => {
  const talk = { id: 'mission.t', title: 'Exposure', number: 27, playAs: 'char.delphine_moore', start: { type: 'talk', who: 'char.w', at: 'loc.arden_hotel' }, requires: { timeWindow: ['20:00', '02:00'] }, objectives: [{ id: 'o1', type: 'dialogue', script: 'dlg.x', text: 'x', marker: 'interior.arden_lobby' }] } as unknown as MissionDef;
  const shut = { ...talk, id: 'mission.s', requires: { missionsDone: ['mission.t'] } } as unknown as MissionDef, a = make({}, 720, [talk, shut]);
  const corner = a.rt.startMarkers(); assert.deepEqual(corner.map((m) => m.id), ['mission.t'], 'open, though not at this hour; the next one is not'); assert.deepEqual(corner[0].window, ['20:00', '02:00']); assert.equal(corner[0].lead, 'char.delphine_moore');
  const host = (a.rt as unknown as { host: Record<string, unknown> }).host; host.room = (id: string) => (id === 'interior.arden_lobby' ? { x: corner[0].x - 31, z: corner[0].z + 7, exact: true } : null);
  const b = a.rt.startMarkers()[0]; assert.deepEqual([b.x, b.z], [corner[0].x - 31, corner[0].z + 7]);
  a.rt.begin(talk); assert.deepEqual(a.rt.startMarkers(), []);
});

test('no small job begins by itself in the room where somebody of the story waits for this lead (M27: Rita\'s parlour game over Wurtz)', () => {
  const talk = { id: 'mission.t', title: 'T', number: 27, playAs: 'char.teddy_arce', start: { type: 'talk', who: 'char.w', at: 'loc.arden_hotel' }, objectives: [{ id: 'o1', type: 'wait', seconds: 5, text: 'x' }] } as unknown as MissionDef;
  const game = { id: 'activity.g', kind: 'side', title: 'G', start: { type: 'enter_interior', marker: 'interior.arden_lobby' }, objectives: [{ id: 'o1', type: 'wait', seconds: 5, text: 'g' }] } as unknown as MissionDef;
  const go = (defs: MissionDef[]) => { const a = make({}, 1300, defs), h = (a.rt as unknown as { host: Record<string, unknown> }).host, at = a.rt.where('loc.arden_hotel')!; h.room = () => ({ x: at.x, z: at.z, exact: true }); h.player = () => ({ x: at.x, z: at.z, lead: 'char.teddy_arce', inCar: false, interior: 'hero', where: { ids: ['interior.arden_lobby', 'interior.arden_lobby', 'lobby'], units: ['interior.arden_lobby'] } }); for (let i = 0; i < 4; i++) a.rt.update(1); return a.rt.active?.def.id ?? null; };
  assert.equal(go([game]), 'activity.g'); assert.equal(go([game, talk]), null); assert.equal(go([game, { ...talk, playAs: 'char.nick_varelas' } as MissionDef]), 'activity.g', 'another lead\'s job does not hold it up');
});
