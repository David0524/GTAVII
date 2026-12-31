import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState, type DialogueLine } from '../src/mission/MissionRuntime';
import { walkDialogue } from '../src/mission/dialogueWalk';

const streets = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8'));
const world = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8'));
const placeRecs = new Map((JSON.parse(fs.readFileSync('content/places.json', 'utf8')).places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(streets, placeRecs, new Map(world.heroes.map((h: { id: string }) => [h.id, h])));
const at = places.resolve('Broadway & W 34th St')!;
const flush = () => new Promise((r) => setTimeout(r, 0));

function rig(lines: DialogueLine[], pick: string, extra: Partial<MissionHost> = {}, objectives: MissionDef['objectives'] = [{ id: 'o1', type: 'dialogue', script: 'dlg.t' }]) {
  const def: MissionDef = { id: 'mission.t', title: 'T', start: { type: 'auto', at: 'Broadway & W 34th St' }, objectives };
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const p = { x: at.x, z: at.z, lead: 'char.teddy_arce', inCar: false, interior: null as string | null };
  const said: string[] = [], ends: string[] = [];
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 720, date: '1974-06-21' }), state: () => st,
    loadDialogue: async () => ({ lines }), say: async (l) => { said.push(l.id); }, choose: async () => pick,
    objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e) => ends.push(e.result), addMoney: () => {}, ...extra,
  };
  const rt = new MissionRuntime(host, places, new Map([[def.id, def]]), [], placeRecs);
  const tick = async (n: number, dt = 1) => { for (let k = 0; k < n; k++) { rt.update(dt); await flush(); await flush(); } };
  return { rt, st, said, ends, tick };
}

const offer: DialogueLine[] = [
  { id: 'l1', speaker: 'char.carmine', text: 'a' },
  { id: 'c1', choices: [{ text: 'No.', goto: 'l_hard' }, { text: 'Not tonight', goto: 'l_soft' }, { text: 'Who?', goto: 'l_who' }] },
  { id: 'l_hard', text: 'h' }, { id: 'l_hard2', text: 'h2', goto: 'l_end' },
  { id: 'l_soft', text: 's' }, { id: 'l_soft2', text: 's2', goto: 'l_end' },
  { id: 'l_who', text: 'w' }, { id: 'l_who2', text: 'w2', goto: 'l_end' },
  { id: 'l_end', text: 'e' },
];

test('narrative pass13: picked 0 → l_hard, l_hard2, l_end only (not every branch in file order)', async () => {
  for (const [pick, want] of [['0', ['l1', 'l_hard', 'l_hard2', 'l_end']], ['1', ['l1', 'l_soft', 'l_soft2', 'l_end']], ['2', ['l1', 'l_who', 'l_who2', 'l_end']]] as const) {
    const r = rig(offer, pick); await r.tick(6);
    assert.deepEqual(r.said, want, `pick ${pick}`);
  }
});

test('if: "!flag.x" plays when x is unset and is skipped when set; a skipped line does not take its goto', async () => {
  const lines: DialogueLine[] = [{ id: 'a', if: '!flag.m01_witness_stopped', text: 'called path', goto: 'z' }, { id: 'b', if: 'flag.m01_witness_stopped', text: 'stopped path' }, { id: 'z', text: 'end' }];
  const r = rig(lines, '0'); await r.tick(6);
  assert.deepEqual(r.said, ['a', 'z']);
  const r2 = rig(lines, '0'); r2.st.flags['flag.m01_witness_stopped'] = true; await r2.tick(6);
  assert.deepEqual(r2.said, ['b', 'z']);
});

test('every shipped dialogue walks without one branch running into a sibling', () => {
  let n = 0; const bleed: string[] = [];
  for (const f of fs.readdirSync('content/dialogue').filter((x) => x.endsWith('.json'))) {
    const lines = JSON.parse(fs.readFileSync(`content/dialogue/${f}`, 'utf8')).lines as DialogueLine[] | undefined;
    if (!Array.isArray(lines)) continue;
    for (const cl of lines.filter((l) => l.choices?.length && l.choices.every((c) => c.goto))) {
      n++; const heads = new Set(cl.choices!.map((c) => c.goto!));
      cl.choices!.forEach((c, k) => { const w = walkDialogue(lines, {}, (id) => (id === cl.id ? k : 0)); const o = w.filter((id) => heads.has(id) && id !== c.goto); if (o.length) bleed.push(`${f}:${cl.id}/${k} → ${o.join(',')}`); });
    }
  }
  assert.ok(n > 10, `${n} choice points`);
  assert.deepEqual(bleed, []);
});

const chase: MissionDef['objectives'] = [{ id: 'o7b', type: 'chase', target: 'npc.sro_resident', catchDistanceM: 3, witness: { to: 'Broadway & W 31st St', onStopped: { setFlags: ['flag.m01_witness_stopped'] }, onCalled: { setFlags: ['flag.m01_witness_called'] } } }];

test('witness chase: no gameplay hook → the timeout counts as called (never a silent pass)', async () => {
  const r = rig([], '0', {}, chase);
  await r.tick(10);
  assert.equal(r.ends.length, 0, 'not done after 10 s (was: done after 3 s, no flag)');
  await r.tick(32);
  assert.equal(r.st.flags['flag.m01_witness_called'], true);
  assert.notEqual(r.st.flags['flag.m01_witness_stopped'], true);
  assert.deepEqual(r.ends, ['passed']);
});

test("witness chase: gameplay's outcome decides (stopped sets only onStopped)", async () => {
  let out: 'pending' | 'stopped' = 'pending'; const begun: string[] = [];
  const r = rig([], '0', { witnessBegin: (k) => { begun.push(k); return true; }, witnessOutcome: () => out }, chase);
  await r.tick(4);
  assert.deepEqual(begun, ['mission.t.o7b']);
  out = 'stopped'; await r.tick(2);
  assert.equal(r.st.flags['flag.m01_witness_stopped'], true);
  assert.notEqual(r.st.flags['flag.m01_witness_called'], true);
  assert.deepEqual(r.ends, ['passed']);
});

test('the witness who ran is back in his scene; who sits there already is there all along (M1, Mr. Lefkowitz)', async () => {
  let out: 'pending' | 'stopped' = 'pending'; const staged: string[][] = [];
  const r = rig([{ id: 'l1', speaker: 'npc.sro_resident', text: 'Or Takis.' }] as DialogueLine[], '0', { witnessBegin: () => true, witnessOutcome: () => out, agentBegin: () => true, stage: (q: { who: string }[]) => { staged.push(q.map((x) => x.who)); return () => undefined; }, stagedAt: () => null, staging: (_m: string, o: string) => (o === 'o8' ? { mission: 'mission.t', objective: 'o8', people: [{ who: 'char.odessa_pruitt' }, { who: 'npc.sro_resident' }] } : null) } as never,
    [...chase, { id: 'o8', type: 'dialogue', script: 'dlg.x', text: 'Check on her', place: 'here' }] as never);
  await r.tick(4); assert.deepEqual(staged, [['char.odessa_pruitt']]); out = 'stopped'; await r.tick(3); assert.deepEqual(staged.at(-1), ['char.odessa_pruitt', 'npc.sro_resident']); assert.equal(staged.length, 2);
});
