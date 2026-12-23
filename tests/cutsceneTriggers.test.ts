/** Mission cutscenes: narrative's trigger table, and a scene speaking exactly the lines the mission runner would. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Timeline } from '../src/cinematics/Timeline';
import { applyLayout, type Cutscene, type CutsceneLayout, type DialogueLine } from '../src/cinematics/schema';
import { playedLines, type SceneLine } from '../src/cinematics/playedLines';
import { sceneFor, type SceneTrigger } from '../src/cinematics/triggers';
import { walkDialogue, type Requires, type WalkState } from '../src/mission/dialogueWalk';

const J = <T>(p: string) => JSON.parse(fs.readFileSync(p, 'utf8')) as T;
const table = J<{ triggers: SceneTrigger[] }>('content/cutscene_triggers.json').triggers;
const missions = new Map(fs.readdirSync('content/missions', { recursive: true }).map(String).filter((f) => f.endsWith('.json')).map((f) => J<{ id: string; objectives?: { id: string; type: string; script?: string }[] }>(`content/missions/${f}`)).filter((m) => m?.id).map((m) => [m.id, m]));
/** scripts nobody has placed in a mission yet (asked of narrative); take a line out when its trigger lands */
const UNPLACED = new Set(['side_screening']);
/** written, not staged yet: these stay spoken dialogue (index.ts isBlocked); take one out when its layout lands */
const UNBLOCKED = ['m06_payout_table', 'm07_yes', 'm12_lunch_counter', 'm15_vault_door', 'm18_the_count', 'm20_the_meeting', 'm25_the_car', 'm29_the_choice'];
const load = (id: string) => {
  const lay = `content/cutscenes/layout/${id}.layout.json`;
  return applyLayout(J<Cutscene>(`content/cutscenes/${id}.json`), fs.existsSync(lay) ? J<CutsceneLayout>(lay) : null).scene;
};
const doc = (script: string) => J<{ id: string; lines: (SceneLine & { speaker: string })[] }>(`content/dialogue/${script.replace(/^dlg\./, '')}.json`);

test('every cutscene has exactly one trigger, and every trigger a script and its own dialogue objective', () => {
  const ids = fs.readdirSync('content/cutscenes').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  for (const id of ids) assert.equal(table.filter((t) => t.cutscene === `cut.${id}`).length, UNPLACED.has(id) ? 0 : 1, `triggers for ${id}`);
  for (const t of table) {
    assert.ok(ids.includes(t.cutscene.slice(4)), `${t.cutscene} has no script`);
    const o = missions.get(t.mission)?.objectives?.find((x) => x.id === t.objective);
    assert.ok(o && o.type === 'dialogue' && o.script === t.replaces, `${t.cutscene}: ${t.mission} ${t.objective} does not play ${t.replaces}`);
    assert.equal(sceneFor(table, t.mission, t.objective, t.replaces), t.cutscene.slice(4));
  }
  assert.equal(new Set(table.map((t) => `${t.mission} ${t.objective}`)).size, table.length, 'two scenes on one objective');
  assert.equal(sceneFor(table, 'mission.nope', 'o1', 'dlg.x'), null);
});

test('a scene a mission plays is staged: every shot has a camera', () => {
  const bare = table.map((t) => t.cutscene.slice(4)).filter((id) => !fs.existsSync(`content/cutscenes/layout/${id}.layout.json`));
  assert.deepEqual(bare.sort(), UNBLOCKED);
  for (const t of table) { const id = t.cutscene.slice(4); if (!bare.includes(id)) for (const s of load(id).shots) assert.ok(s.camera?.keys?.length, `${id} ${s.id} has no camera`); }
});

/** the flags, feelings and money a script's conditions read */
function atoms(lines: SceneLine[]) {
  const flags = new Set<string>(), rel = new Set<string>(); let money = false;
  const req = (r?: Requires) => { for (const f of [...(r?.all ?? []), ...(r?.any ?? []), ...(r?.none ?? []), ...(r?.atLeast?.of ?? [])]) flags.add(f); for (const k of Object.keys(r?.relationship ?? {})) rel.add(k); if (r?.money !== undefined) money = true; };
  for (const l of lines) { for (const p of l.if?.split('&&') ?? []) flags.add(p.trim().replace(/^!+/, '')); req(l.requires); for (const k of Object.keys(l.ifRelationship ?? {})) rel.add(k); }
  return { flags: [...flags], rel: [...rel], money };
}
/** every combination up to 2^12, then every single flag and every pair */
function states(lines: SceneLine[]): WalkState[] {
  const { flags, rel } = atoms(lines), all = [...flags, ...rel.map((r) => `rel:${r}`)], n = all.length, out: WalkState[] = [];
  const mk = (on: string[]) => out.push({ flags: Object.fromEntries(on.filter((a) => !a.startsWith('rel:')).map((a) => [a, true])), relationships: Object.fromEntries(rel.map((r) => [r, on.includes(`rel:${r}`) ? 9 : -9])) });
  if (n <= 12) for (let m = 0; m < 1 << n; m++) mk(all.filter((_, i) => m & (1 << i)));
  else { mk([]); mk(all); for (let i = 0; i < n; i++) for (let j = i; j < n; j++) mk([all[i], all[j]]); }
  return out;
}
const pickSets = (lines: SceneLine[], script: string) => {
  let sets: Map<string, number>[] = [new Map()];
  for (const l of lines) if (l.choices?.length) sets = sets.flatMap((s) => l.choices!.map((_, k) => new Map(s).set(`${script}#${l.id}`, k)));
  return sets;
};

test('a scene speaks exactly the lines the runner would, in order, for every state and every choice', () => {
  let checked = 0;
  for (const t of table) {
    const { lines } = doc(t.replaces), by = new Map(lines.map((l) => [`${t.replaces}#${l.id}`, l])), id = t.cutscene.slice(4);
    for (const st of states(lines)) for (const picks of pickSets(lines, t.replaces)) {
      const on = playedLines(t.replaces, lines, st, picks);
      const want = walkDialogue(lines, st.flags, (c) => picks.get(`${t.replaces}#${c}`)!, { relationships: st.relationships }).filter((l) => { const x = by.get(`${t.replaces}#${l}`)!; return x.text && !x.choices; });
      const tl = new Timeline(load(id), (r) => (by.get(r)?.text ? by.get(r) as unknown as DialogueLine : null), (s) => s, picks, () => null, (f) => st.flags[f], () => false, () => undefined, (r) => on.has(r) || !r.startsWith(`${t.replaces}#`));
      const where = `${id} [${Object.keys(st.flags)}] [${[...picks.values()]}]`;
      assert.deepEqual(tl.lines.map((l) => l.ref.split('#')[1]), want, where);
      checked++;
    }
  }
  assert.ok(checked > 60, `${checked} runs`);
});

test('no dead air: a shot that lost lines closes up, and one that lost them all is cut', () => {
  const L = (id: string, extra = {}) => ({ id, speaker: 'char.x', text: 'Some words to read out loud here.', ...extra });
  const lines = [L('a'), L('b', { if: 'flag.f' }), L('c', { if: 'flag.f' }), L('d')] as SceneLine[];
  const scene = { id: 'cut.t', shots: [{ id: 's1', durationSec: 12, dialogue: ['dlg.t#a', { ref: 'dlg.t#b', t: 6 }], cues: [{ t: 11, cue: 'x' }] }, { id: 's2', durationSec: 5, dialogue: ['dlg.t#c'] }, { id: 's3', durationSec: 4, dialogue: ['dlg.t#d'] }] } as unknown as Cutscene;
  const run = (flags: Record<string, unknown>) => { const on = playedLines('dlg.t', lines, { flags }); return new Timeline(structuredClone(scene), (r) => lines.find((l) => `dlg.t#${l.id}` === r) as unknown as DialogueLine, undefined, new Map(), undefined, undefined, undefined, undefined, (r) => on.has(r)); };
  const off = run({}), full = run({ 'flag.f': true });
  assert.deepEqual(full.shots.map((s) => s.id), ['s1', 's2', 's3']); assert.equal(full.shots[0].durationSec, 12);
  assert.deepEqual(off.shots.map((s) => s.id), ['s1', 's3']);
  assert.ok(off.shots[0].durationSec < 5, `${off.shots[0].durationSec}`);
  assert.ok(off.events.find((e) => e.cue === 'x')!.t < off.shotStart[1], 'its cue still fires in the shot');
});

test('effects made in a scene count for its later lines, and the timeline before a choice never moves', () => {
  const lines = [{ id: 'a', text: 'A.' }, { id: 'c1', choices: [{ goto: 'x', setFlags: ['flag.k'] }, { goto: 'y' }] }, { id: 'x', text: 'X.', goto: 'z' }, { id: 'y', text: 'Y.', goto: 'z' }, { id: 'z', text: 'Z.', if: 'flag.k' }] as SceneLine[];
  const p = (k?: number) => [...playedLines('d', lines, { flags: {} }, new Map(k === undefined ? [] : [['d#c1', k]]))].map((r) => r.slice(2));
  assert.deepEqual(p(), ['a', 'c1']); assert.deepEqual(p(0), ['a', 'c1', 'x', 'z']); assert.deepEqual(p(1), ['a', 'c1', 'y']);
  const st = { flags: {} as Record<string, unknown> }; playedLines('d', lines, st, new Map([['d#c1', 0]])); assert.deepEqual(st.flags, {}, 'the real state is untouched');
});
