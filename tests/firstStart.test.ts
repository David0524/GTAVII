import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FirstStart } from '../src/engine/firstStart';
import WORDS from '../content/ui/loading.json';
import type { PipelineDevice } from '../src/engine/preparePipelines';
import { listOf } from '../tools/load/pipelines';

const rig = (o: { mark?: string; list?: boolean; gl?: boolean; hang?: boolean } = {}) => {
  let land: (() => void)[] = [], key: (() => void) | null = null; const span = { textContent: 'Manhattan', innerText: '' }, num = { textContent: '' }, line = { style: { v: '', setProperty(_: string, v: string) { this.v = v; } } }, cls = new Set<string>(), store = new Map<string, string>(o.mark ? [['t74.shaders', o.mark]] : []);
  const device = { createShaderModule: () => ({}), createBindGroupLayout: () => ({}), createPipelineLayout: () => ({}), createRenderPipelineAsync: () => new Promise<object>((r) => land.push(() => r({}))) } as unknown as PipelineDevice;
  const f = new FirstStart({ device: o.gl ? null : device, load: () => (o.hang ? new Promise(() => {}) : Promise.resolve(o.list === false ? null : { id: 'v2', texts: ['a'], pipes: [1, 2].map(() => ({ layout: 'auto' as const, vertex: { text: 0 } })) })), words: WORDS.firstStart, by: () => 'pad', listMs: 30, skipMs: 20,
    store: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }, card: { classList: { add: (c: string) => cls.add(c) }, querySelector: (q: string) => (q === 'span' ? span : q === 'em' ? num : line) } as unknown as HTMLElement, onKey: (g) => { key = g; return () => { key = null; }; } });
  let over = false; void f.wait().then(() => { over = true; });
  return { f, num, span, line, cls, store, over: () => over, land: () => { for (const g of land.splice(0)) g(); }, key: () => key?.(), listens: () => !!key };
};
const rest = (ms = 5) => new Promise((r) => setTimeout(r, ms));
test('a first start waits with words and a true line, then marks the version', async () => {
  const r = rig({ mark: 'v1' }); await rest(); assert.equal(r.over(), false); assert.ok(r.cls.has('first')); assert.equal(r.span.textContent, WORDS.firstStart.title); assert.equal(r.num.textContent, '0 of 2'); assert.equal(r.line.style.v, 'scaleX(0.45)', 'on its way to the first step');
  r.land(); await rest(60); assert.equal(r.num.textContent, '2 of 2'); assert.equal(r.line.style.v, 'scaleX(1)'); assert.equal(r.over(), true); assert.equal(r.store.get('t74.shaders'), 'v2'); assert.equal(r.f.held!.held.length, 2); assert.equal(r.listens(), false);
});
test('a key goes on after a while, not before; the shaders come all the same', async () => {
  const r = rig(); await rest(); r.key(); await rest(); assert.equal(r.over(), false); await rest(40); assert.equal(r.span.innerText, `${WORDS.firstStart.title}\n${WORDS.firstStart.skipPad}`); r.key(); await rest(); assert.equal(r.over(), true); assert.equal(r.store.size, 0); r.land(); await rest(); assert.equal(r.f.held!.held.length, 2);
});
test('any other start, WebGL2, no list, a list that never comes: nobody waits', async () => {
  for (const o of [{ mark: 'v2' }, { gl: true }, { list: false }, { hang: true }]) { const r = rig(o); await rest(110); assert.equal(r.over(), true, JSON.stringify(o)); assert.equal(r.cls.size, 0); assert.equal(r.f.held, null); r.land(); await rest(); assert.equal(r.f.held, null, 'nothing is prepared'); }
});
test('the list has each pipeline once, whatever it was called, and only the texts it needs', () => {
  const l = listOf({ texts: ['x', 'a', 'b'], pipes: [{ label: '1', t: 1, layout: 'auto', vertex: { text: 1 } }, { label: '2', t: 9, layout: 'auto', vertex: { text: 1 } }, { label: '3', t: 9, layout: 'auto', vertex: { text: 2 } }] });
  assert.deepEqual(l.texts, ['a', 'b']); assert.equal(l.pipes.length, 2); assert.ok(!('label' in l.pipes[0]));
});
