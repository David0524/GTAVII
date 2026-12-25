import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { act, nodAt } from '../src/cinematics/acting'; import { EXPRESSIONS } from '../src/characters/face/shapes'; import { Performance } from '../src/cinematics/performance';
const L = "Rule one: I don't hold money I can't count. Rule two: I count everything.";
test('every line of the game gets a face that acts: known expressions, sane weights, back to rest at the end', () => {
  let n = 0; for (const f of fs.readdirSync('content/dialogue').filter((x) => x.endsWith('.json'))) for (const l of JSON.parse(fs.readFileSync(`content/dialogue/${f}`, 'utf8')).lines ?? []) {
    if (!l.text) continue; const a = act(l.text, l.emotion, 1 + l.text.length * 0.06); n++; if (l.emotion === 'inner') { assert.equal(a.expr.length, 0); continue; }
    const end: Record<string, number> = {}; for (const [t, k, w] of a.expr) { assert.ok(EXPRESSIONS.includes(k), k); assert.ok(w >= 0 && w <= 1.001 && Number.isFinite(t), `${l.id} ${k} ${w}`); end[k] = w; } for (const k in end) assert.equal(end[k], 0, `${l.id} ends with ${k}`);
    assert.ok(a.expr.some((e) => e[1] === 'breath') && (a.nod.length > 0 || l.text.split(' ').length < 5), l.text);
  } assert.ok(n > 1000, String(n));
});
test('a line plays the same twice, two lines do not play alike', () => { const a = JSON.stringify(act(L, 'brisk', 5)); assert.equal(JSON.stringify(act(L, 'brisk', 5)), a); assert.notEqual(JSON.stringify(act(L.replace('money', 'paper'), 'brisk', 5).expr), JSON.stringify(act(L, 'brisk', 5).expr)); assert.equal(nodAt([[1, 0.05]], 3), 0); });
test('eyes the scene puts on the work stay there, whatever the line', () => {
  const P = new Performance([{ id: 's', actors: { d: { keys: [], look: [{ t: 0, at: [0, 0.6, -0.4], blend: 0 }], lips: 'auto' }, r: { keys: [] } } as never }], [0], [{ ref: 'a', text: L, shot: 's', t0: 1, t1: 6, speakerId: 'd', emotion: 'brisk' }, { ref: 'b', text: 'Yes.', shot: 's', t0: 7, t1: 8, speakerId: 'r' }], (id, l) => l.speakerId === id);
  const W = { rootOf: (a: string) => (a === 'r' ? { x: 0, y: 0, z: -2 } : { x: 0, y: 0, z: 0 }) } as never, y = (t: number) => P.frame('d', t, { x: 0, z: 0, heading: 0 }, W).look.at![1]; const all = Array.from({ length: 100 }, (_, i) => y(i * 0.08));
  assert.ok(Math.max(...all) <= 0.6 && Math.min(...all) > 0.4, all.map((v) => v.toFixed(1)).join(' '));
});
