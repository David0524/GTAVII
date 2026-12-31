import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { playedLines, type SceneLine } from '../src/cinematics/playedLines';
import { Timeline, readingTime } from '../src/cinematics/Timeline';
import { validateCutscene, lensToFov, fovToLens, applyLayout, extractLayout, type Cutscene, type CutsceneLayout, type DialogueLine } from '../src/cinematics/schema';

const m01Script = JSON.parse(fs.readFileSync('content/cutscenes/m01_opening.json', 'utf8')) as Cutscene;
const m01Layout = JSON.parse(fs.readFileSync('content/cutscenes/layout/m01_opening.layout.json', 'utf8')) as CutsceneLayout;
const m01 = applyLayout(m01Script, m01Layout).scene;
const prow = JSON.parse(fs.readFileSync('content/dialogue/m01_prow.json', 'utf8')) as { id: string; lines: DialogueLine[] };
const dlg = (ref: string) => { const [s, l] = ref.split('#'); return s === prow.id ? prow.lines.find((x) => x.id === l) ?? null : null; };

test('M1 opening validates and every dialogue ref resolves', () => {
  assert.deepEqual(validateCutscene(m01), []);
  const tl = new Timeline(m01, dlg);
  assert.ok(tl.duration > 44 && tl.duration < 52, String(tl.duration)); // (the words set it: a shot holds to its last one)
  assert.ok(tl.lines.length === 5 && tl.lines.every((l) => !l.text.startsWith('[')), 'all five prow lines found');
});

test('dialogue fits its shot at reading pace and never overlaps', () => {
  const tl = new Timeline(m01, dlg);
  for (let i = 1; i < tl.lines.length; i++) assert.ok(tl.lines[i].t0 >= tl.lines[i - 1].t1 - 1e-6, `line ${i} overlaps`);
  for (const l of tl.lines) {
    const si = tl.shots.findIndex((s) => s.id === l.shot), end = tl.shotStart[si] + tl.shots[si].durationSec;
    assert.ok(l.t1 <= end + 0.6 + 1e-6, `${l.ref} runs past its shot`);
    assert.ok(l.t1 - l.t0 >= Math.min(readingTime(l.text), end + 0.6 - l.t0) - 1e-6);
  }
});

test('camera is continuous inside shots (no jumps between frames)', () => {
  const tl = new Timeline(m01, dlg);
  for (let i = 0; i < m01.shots.length; i++) {
    const s0 = tl.shotStart[i], d = m01.shots[i].durationSec;
    let prev = tl.camera(s0 + 0.001);
    for (let t = s0 + 1 / 60; t < s0 + d - 0.01; t += 1 / 60) {
      const c = tl.camera(t), jump = Math.hypot(c.pos[0] - prev.pos[0], c.pos[1] - prev.pos[1], c.pos[2] - prev.pos[2]);
      const cut = m01.shots[i].camera?.keys?.some((k) => k.ease === 'hold' && Math.abs(k.t - (t - s0)) < 1 / 30); // a cut to whoever answers is a cut
      assert.ok(jump < 1.2 || cut, `shot ${m01.shots[i].id}: ${jump.toFixed(2)} m in one frame at t=${t.toFixed(2)}`);
      prev = c;
    }
  }
});

test('the last shot lands exactly on the gameplay pose (seamless blend out)', () => {
  const tl = new Timeline(m01, dlg);
  const gp = { pos: [-0.9, 2.2, -16.2] as [number, number, number], look: [-4, 1.7, -30] as [number, number, number], fov: 55 };
  const end = tl.camera(tl.duration - 1e-4, gp);
  assert.ok(Math.hypot(end.pos[0] - gp.pos[0], end.pos[1] - gp.pos[1], end.pos[2] - gp.pos[2]) < 0.01);
  assert.ok(Math.abs(end.fov - gp.fov) < 0.5);
});

test('lens maths: 35 mm film focal length <-> vertical FOV', () => {
  assert.ok(Math.abs(lensToFov(50) - 26.99) < 0.05);
  assert.ok(Math.abs(fovToLens(lensToFov(85)) - 85) < 1e-6);
});

test('actors carry blocking across cuts and walk between keys', () => {
  const tl = new Timeline(m01, dlg);
  const s5 = tl.shotStart[4];
  const a = tl.actor('mayhew', s5 + 2)!;
  assert.equal(a.anim, 'walk');
  assert.ok(a.x > -9.0 && a.x < -4.4); // walking into the over-the-shoulder (restaged: he was 30 m off)
  assert.ok(tl.actor('teddy', 0) && tl.actor('teddy', 40));
});

test('validation catches broken layouts with precise paths', () => {
  const bad = structuredClone(m01); bad.shots[1].camera!.keys[1].t = 99; (bad.shots[2] as { dialogue: string[] }).dialogue = ['m01#x'];
  const errs = validateCutscene(bad);
  assert.ok(errs.some((e) => /shots\[1\].*keys\[1\]\.t outside/.test(e)));
  assert.ok(errs.some((e) => /shots\[2\].*dialogue/.test(e)));
});

test("every cutscene narrative ships validates and times (script-only files play with placeholders)", () => {
  for (const f of fs.readdirSync('content/cutscenes').filter((n) => n.endsWith('.json'))) {
    const c = JSON.parse(fs.readFileSync(`content/cutscenes/${f}`, 'utf8')) as Cutscene;
    const tl = new Timeline(c);
    assert.ok(Number.isFinite(tl.duration) && tl.duration > 0, `${f}: duration ${tl.duration}`);
    const errs = validateCutscene(c).filter((e) => !/not in cast/.test(e));
    assert.deepEqual(errs, [], `${f}: ${errs.join('; ')}`);
    for (let t = 0; t <= tl.duration; t += 0.5) { const p = tl.camera(t); assert.ok(p.pos.every(Number.isFinite), `${f} camera NaN at ${t}`); }
  }
});

test('script and layout stay separate: every layout matches a script, and extract(apply) round-trips', () => {
  for (const f of fs.readdirSync('content/cutscenes/layout')) {
    const id = f.replace('.layout.json', '');
    assert.ok(fs.existsSync(`content/cutscenes/${id}.json`), `${f}: no script`);
    const script = JSON.parse(fs.readFileSync(`content/cutscenes/${id}.json`, 'utf8')) as Cutscene;
    const layout = JSON.parse(fs.readFileSync(`content/cutscenes/layout/${f}`, 'utf8')) as CutsceneLayout;
    const { scene, orphans } = applyLayout(script, layout);
    assert.deepEqual(orphans, [], `${f}: layout shots missing from the script`);
    const again = applyLayout(script, extractLayout(scene, script)).scene;
    assert.deepEqual(new Timeline(again, dlg).camera(20), new Timeline(scene, dlg).camera(20));
    assert.equal(new Timeline(again).duration, new Timeline(scene).duration);
    // the script's own text survives the merge
    for (const s of script.shots) assert.equal(scene.shots.find((x) => x.id === s.id)!.framing, s.framing);
  }
});

test('branch shots (showIf) play only for the picked option, and timing before the hold is unchanged', () => {
  const c = JSON.parse(fs.readFileSync('content/cutscenes/m29_the_choice.json', 'utf8')) as Cutscene;
  assert.deepEqual(validateCutscene(c).filter((e) => !/not in cast/.test(e)), []);
  const before = new Timeline(c);
  assert.ok(!before.shots.some((s) => s.showIf), 'unresolved: no branch shots');
  const hold = c.shots.find((s) => s.waitFor === 'choice')!;
  for (let opt = 0; opt < 4; opt++) {
    const tl = new Timeline(c, undefined, undefined, new Map([[hold.choices!, opt]]));
    const branch = tl.shots.filter((s) => s.showIf);
    assert.equal(branch.length, 1, `option ${opt}: exactly one branch shot`);
    assert.equal(branch[0].showIf!.option, opt);
    const hi = tl.shots.indexOf(hold);
    assert.deepEqual(tl.shotStart.slice(0, hi + 1), before.shotStart.slice(0, hi + 1));
  }
  assert.equal(new Timeline(c, undefined, undefined, 'all').shots.length, c.shots.length);
  const bad = structuredClone(c); bad.shots[0].showIf = { choice: hold.choices!, option: 0 };
  assert.ok(validateCutscene(bad).some((e) => /not an earlier choice hold/.test(e)));
});

test('the screening plays its full version when Mrs. Cho\'s quest is done, solo when it isn\'t (line conditions)', () => {
  const sc = JSON.parse(fs.readFileSync('content/cutscenes/side_screening.json', 'utf8')) as Cutscene;
  assert.deepEqual(validateCutscene(sc), []);
  const { lines } = JSON.parse(fs.readFileSync('content/dialogue/side_screening.json', 'utf8')) as { lines: SceneLine[] };
  const ids = (done: boolean) => { const on = playedLines('dlg.side_screening', lines, { flags: { 'flag.harold_on_screen': done } }); return new Timeline(structuredClone(sc), () => null, (s) => s, new Map(), () => null, () => undefined, () => false, () => undefined, (r) => on.has(r)).shots.map((s) => s.id); };
  const full = ids(true), solo = ids(false);
  assert.ok(full.includes('s2') && full.includes('s7') && full.includes('s9') && !full.includes('s2b'));
  assert.ok(solo.includes('s2b') && solo.includes('s9b') && !solo.includes('s7'));
  assert.ok(full.includes('s4') && solo.includes('s4'), 'the film plays in both');
  assert.equal(solo[0], 's2b'); assert.equal(solo.at(-1), 's10'); assert.equal(full.at(-1), 's10');
});

test('a layout shot can turn a cinema projector off (projector: false reaches the merged shot)', async () => {
  const { applyLayout } = await import('../src/cinematics/schema');
  const script = { id: 'cut.x', shots: [{ id: 's1', type: 'wide', durationSec: 2 }, { id: 's2', type: 'wide', durationSec: 2 }] } as never;
  const { scene } = applyLayout(script, { id: 'cut.x', format: 't74-cutscene-layout', version: 1, shots: { s2: { projector: false } } });
  assert.equal((scene.shots[0] as { projector?: boolean }).projector, undefined);
  assert.equal((scene.shots[1] as { projector?: boolean }).projector, false);
});

test('voiced lines time the scene: a shot is held until its rendered line ends; unvoiced lines keep the reading estimate', () => {
  const scene = { id: 'cut.v', shots: [
    { id: 's1', type: 'medium', durationSec: 2, dialogue: ['d#a'] },
    { id: 's2', type: 'medium', durationSec: 3, dialogue: ['d#b'] },
  ] } as unknown as Cutscene;
  const lines: Record<string, DialogueLine> = { 'd#a': { id: 'a', speaker: 'char.x', text: 'A long rendered line that runs on.' }, 'd#b': { id: 'b', speaker: 'char.y', text: 'Short.' } };
  const tl = new Timeline(scene, (r) => lines[r] ?? null, (s) => s, new Map(), () => null, () => undefined, () => false, (sp) => (sp === 'char.x' ? 4.0 : undefined));
  assert.ok(tl.shots[0].durationSec >= 0.3 + 4.25, 'the shot stretched to the voice');
  assert.equal(tl.shotStart[1], tl.shots[0].durationSec);
  assert.equal(tl.shots[1].durationSec, 3, 'an unvoiced shot keeps its length');
});

test('an actor placed with one key holds that mark to the cut instead of sliding to the next shot', () => {
  const scene = { id: 'cut.h', shots: [
    { id: 's1', type: 'wide', durationSec: 4, actors: { a: { keys: [{ t: 0, x: 0, z: 0, heading: 0 }] } } },
    { id: 's2', type: 'wide', durationSec: 4, actors: { a: { keys: [{ t: 0, x: 10, z: 0, heading: 0 }] } } },
  ] } as unknown as Cutscene;
  const tl = new Timeline(scene);
  assert.ok(Math.abs(tl.actor('a', 3.5)!.x) < 1e-6, 'still on the s1 mark late in s1');
  assert.ok(Math.abs(tl.actor('a', 4.2)!.x - 10) < 1e-6, 'on the s2 mark after the cut');
});

test('a whisper overlaps the line before it, a beat behind, and the cut lands on it', () => {
  const scene = { id: 'cut.w', shots: [
    { id: 'film', type: 'medium', durationSec: 9, dialogue: ['d#a', 'd#b'] },
    { id: 'face', type: 'close', durationSec: 3, dialogue: [{ ref: 'd#c', overlap: 0.4 }] },
  ] } as unknown as Cutscene;
  const L: Record<string, DialogueLine> = { 'd#a': { id: 'a', speaker: 'x', text: 'Seen this man?' }, 'd#b': { id: 'b', speaker: 'h', text: 'That I can do.' }, 'd#c': { id: 'c', speaker: 'c', text: 'That I can do.', emotion: 'whisper' } };
  const tl = new Timeline(scene, (r) => L[r] ?? null);
  const b = tl.lines.find((l) => l.ref === 'd#b')!, c = tl.lines.find((l) => l.ref === 'd#c')!;
  assert.ok(Math.abs(c.t0 - (b.t0 + 0.4)) < 1e-6, 'a beat behind him');
  assert.ok(c.t0 < b.t1, 'over his line, not after it');
  assert.ok(Math.abs(tl.shotStart[1] - (c.t0 - 0.15)) < 1e-6, 'the cut to her face lands on the whisper');
  assert.equal(tl.lineAt(c.t0 + 0.05)!.ref, 'd#c', 'the subtitle shows the line being said now');
});

test('a choice hold has a frame of its own and does not subtitle its choice ref', () => {
  const c = JSON.parse(fs.readFileSync('content/cutscenes/m09_concourse.json', 'utf8')) as Cutscene;
  const tl = new Timeline(c);
  const i = tl.shots.findIndex((s) => s.waitFor === 'choice'), hold = tl.shots[i];
  assert.ok(!tl.lines.some((l) => l.ref === hold.choices), 'the choice ref is the list, not a line');
  assert.ok(hold.durationSec > 0, 'an untimed hold settles for a moment');
  // where the player freezes it (just inside its end) is still the hold, not the next shot
  assert.equal(tl.shotIndexAt(tl.shotStart[i] + hold.durationSec - 1e-3), i);
});

test('a layout setRadius reaches the scene (a busy interior clears less round the subjects)', () => {
  const script = JSON.parse(fs.readFileSync('content/cutscenes/m09_concourse.json', 'utf8')) as Cutscene;
  const lay = JSON.parse(fs.readFileSync('content/cutscenes/layout/m09_concourse.layout.json', 'utf8')) as CutsceneLayout;
  assert.equal(applyLayout(script, lay).scene.setRadius, 4);
  const street = JSON.parse(fs.readFileSync('content/cutscenes/layout/m10_five_am.layout.json', 'utf8')) as CutsceneLayout;
  assert.equal(applyLayout(JSON.parse(fs.readFileSync('content/cutscenes/m10_five_am.json', 'utf8')) as Cutscene, street).scene.setRadius, undefined);
});

test('a layout decor flag reaches the scene (m22 raises cine.m22_lobby for interiors\' broadcast variant)', () => {
  const lay = JSON.parse(fs.readFileSync('content/cutscenes/layout/m22_the_address.layout.json', 'utf8')) as CutsceneLayout;
  const script = JSON.parse(fs.readFileSync('content/cutscenes/m22_the_address.json', 'utf8')) as Cutscene;
  assert.deepEqual(applyLayout(script, lay).scene.flags, ['cine.m22_lobby']);
});

test('a cut that moves somebody less than a meter sets his feet down with him; a walk and a run do not', async () => {
  const { cutsTo } = await import('../src/cinematics/placeActor');
  assert.ok(cutsTo(0.78, 0), 'Yiannis, M15 s7'); assert.ok(cutsTo(0.78, 0.14), 'out of a walk'); assert.ok(!cutsTo(0.14, 0), 'the first step at ten pictures a second'); assert.ok(!cutsTo(0.5, 0.5), 'a run'); assert.ok(!cutsTo(0, 0));
});
