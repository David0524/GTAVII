/** Conditions and effects on dialogue lines and choices, on the shipped dialogue. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places } from '../src/mission/places';
import { MissionRuntime, type DialogueLine, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { meets, walkDialogue } from '../src/mission/dialogueWalk';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const lines = (id: string) => read(`content/dialogue/${id}.json`).lines as DialogueLine[];
const places = new Places(read('public/data/streets.json'), new Map(), new Map());
const flags = (...f: string[]) => Object.fromEntries(f.map((x) => [x, true]));

function rig(script: DialogueLine[], pick: () => string, st: Partial<NarrativeState> = {}, cash = 0) {
  const def = { id: 'mission.t', title: 'T', start: { type: 'talk' }, objectives: [{ id: 'd', type: 'dialogue', script: 'dlg.t' }, { id: 'g', type: 'goto', to: 'Broadway & W 34th St' }] } as MissionDef;
  const state: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {}, ...st }, said: string[] = [], offered: { id: string; disabled?: string }[][] = []; let money = cash, saves = 0;
  const host: MissionHost = { player: () => ({ x: 1e5, z: 1e5, lead: 'l', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-06-21' }), state: () => state, loadDialogue: async () => ({ lines: script }),
    say: async (l) => { said.push(l.id); }, choose: async (_p, c) => { offered.push(c); return pick(); }, objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: (c) => { money += c; }, money: () => money, checkpoint: () => { saves++; } };
  const rt = new MissionRuntime(host, places, new Map([[def.id, def], ['mission.u', { ...def, id: 'mission.u' }]]), [], new Map());
  const settle = async () => { for (let i = 0; i < 60; i++) await new Promise((r) => setTimeout(r, 0)); };
  return { rt, def, state, said, offered, settle, cash: () => money, saves: () => saves };
}

test('M29 hand-over: only the ending the player chose plays, not all four', async () => {
  const r = rig(lines('m29_handover'), () => '0', { flags: flags('flag.ledger_kept') }); r.rt.begin(r.def); await r.settle();
  // (each ending's lines carry its letter; how many there are is the writers' business)
  assert.ok(r.said.length >= 2 && r.said.every((id) => id.endsWith('c')), r.said.join());
  const burned = walkDialogue(lines('m29_handover'), flags('flag.ledger_burned')); assert.ok(burned.length >= 2 && burned.every((id) => id.endsWith('d')), burned.join());
});

test('M32: the last scene is one line per thread', () => {
  const ids = walkDialogue(lines('m32_prow'), flags('flag.ledger_kept', 'flag.delphine_shop', 'flag.tina_gone', 'flag.corwin_kept'));
  assert.ok(ids.includes('l3c') && ids.includes('l4b') && ids.includes('l5b') && ids.includes('l7c'));
  for (const no of ['l3a', 'l3b', 'l3d', 'l4a', 'l4c', 'l5a', 'l5c', 'l7a', 'l7b', 'l7d']) assert.ok(!ids.includes(no), no);
});

test('M29 choice: an ending not earned is greyed with its reason and cannot be picked', async () => {
  const r = rig(lines('m29_choice'), () => '1'); r.rt.begin(r.def); await r.settle();
  assert.deepEqual(r.offered[0].map((c) => c.disabled ?? null), ["Needs a witness who'll testify.", 'Needs two sources and a clean editor.', null, null]);
  assert.ok(!r.state.flags['flag.ledger_to_press']); assert.ok(r.state.flags['flag.ledger_kept'], 'a closed pick falls to the first open one');
  const ok = rig(lines('m29_choice'), () => '1', { flags: flags('flag.have_kearney_list', 'flag.photo_file_3', 'flag.editor_neutralised') }); ok.rt.begin(ok.def); await ok.settle();
  assert.equal(ok.offered[0][1].disabled, undefined); assert.ok(ok.state.flags['flag.ledger_to_press']);
});

test('conditions: any, none, atLeast, relationship, money', () => {
  const s = { flags: flags('a', 'b'), relationships: { 'x/y': 2 }, money: 100 };
  assert.ok(meets({ any: ['a', 'z'] }, s) && !meets({ any: ['z'] }, s) && !meets({ none: ['a'] }, s) && meets({ atLeast: { n: 2, of: ['a', 'b', 'c'] } }, s) && !meets({ atLeast: { n: 2, of: ['a', 'c'] } }, s));
  assert.ok(meets({ relationship: { 'x/y': '>=2' } }, s) && !meets({ relationship: { 'x/y': '<2' } }, s) && meets({ relationship: { 'n/m': '>-3' } }, s));
  assert.ok(meets({ money: 100 }, s) && !meets({ money: 101 }, s));
});

test('every condition in content is one the runner reads', () => {
  const REQ = new Set(['all', 'any', 'none', 'atLeast', 'relationship', 'money']);
  for (const f of fs.readdirSync('content/dialogue').filter((x) => x.endsWith('.json'))) for (const l of (read(`content/dialogue/${f}`).lines ?? []) as DialogueLine[]) {
    for (const r of [l.requires, ...(l.choices ?? []).map((c) => c.requires)]) for (const k of Object.keys(r ?? {})) assert.ok(REQ.has(k), `${f} ${l.id}: requires.${k}`);
    for (const e of [...Object.values(l.ifRelationship ?? {}), ...(l.choices ?? []).flatMap((c) => Object.values(c.requires?.relationship ?? {}))]) assert.match(e, /^(>=|<=|>|<|=)-?\d+$/);
  }
});

test('a choice changes feelings, flags and money once; a second go replaces the first answer', async () => {
  let pick = '0';
  const r = rig([{ id: 'c', choices: [{ text: 'A', setFlags: ['flag.a'], setRelationships: { 'x/y': 2 }, money: -500 }, { text: 'B', setFlags: ['flag.b'], setRelationships: { 'x/y': -1 } }] }, { id: 'l', text: 't', setFlags: ['flag.line'] }], () => pick, { flags: flags('flag.old') }, 1000);
  r.rt.begin(r.def); await r.settle(); assert.deepEqual([r.state.relationships['x/y'], r.cash(), r.state.flags['flag.line']], [2, 500, true]);
  r.rt.fail('x'); r.rt.retry(); await r.settle(); assert.equal(r.state.relationships['x/y'], 2, 'same answer: counted once');
  pick = '1'; r.rt.fail('x'); r.rt.retry(); await r.settle();
  assert.equal(r.state.relationships['x/y'], -1); assert.ok(!r.state.flags['flag.a'] && r.state.flags['flag.b'] && r.state.flags['flag.old']);
});

test('carrying on after a failed retry: the next job takes its own checkpoint', async () => {
  const r = rig([], () => '0'); r.rt.begin(r.def); assert.equal(r.saves(), 1);
  r.rt.fail('x'); r.rt.retry(); assert.equal(r.saves(), 1); r.rt.fail('x');
  r.rt.begin({ ...r.def, id: 'mission.u' }); assert.equal(r.saves(), 2);
});
