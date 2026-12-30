import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparePipelines, type ListedPipeline, type PipelineDevice, type PipelineList } from '../src/engine/preparePipelines';

const rig = (bad = '') => {
  const made = { modules: 0, groups: 0, layouts: 0, render: [] as Record<string, any>[], compute: 0, most: 0 }; let now = 0;
  const go = async (d: Record<string, any>) => { made.most = Math.max(made.most, ++now); await new Promise((r) => setTimeout(r, 1)); now--; if (d.fragment?.module.code === bad) throw new Error('refused'); };
  const device = { createShaderModule: (d: { code: string }) => (made.modules++, d), createBindGroupLayout: (d: object) => (made.groups++, d), createPipelineLayout: (d: object) => (made.layouts++, d),
    createRenderPipelineAsync: async (d: Record<string, any>) => { made.render.push(d); await go(d); }, createComputePipelineAsync: async (d: Record<string, any>) => { made.compute++; await go(d); } } as unknown as PipelineDevice;
  return { made, device };
};
const G = { entries: [{ binding: 0, visibility: 2, buffer: {} }] }, pipe = (v: number, f: number): ListedPipeline => ({ layout: [G, null], vertex: { text: v, entryPoint: 'main' }, fragment: { text: f, entryPoint: 'main', targets: [{ format: 'rgba16float' }] }, primitive: { topology: 'triangle-list' } });
const list: PipelineList = { texts: ['v', 'a', 'b', 'c'], pipes: [pipe(0, 1), pipe(0, 2), pipe(0, 1), { layout: 'auto', compute: { text: 3 } }] };

test('every pipeline is asked for with its own words and settings; texts and layouts are made once', async () => {
  const { made, device } = rig(), seen: number[] = [], r = await preparePipelines(device, list, { at: 2, onProgress: (p) => seen.push(p.done + p.failed) });
  assert.deepEqual([r.done, r.failed, r.all, r.held.length], [4, 0, 4, 4]); assert.deepEqual(seen, [1, 2, 3, 4]); assert.ok(made.most <= 2);
  assert.equal(made.modules, 4); assert.equal(made.groups, 1); assert.equal(made.layouts, 1); assert.equal(made.compute, 1);
  const d = made.render[1]; assert.equal(d.fragment.module.code, 'b'); assert.equal(d.fragment.text, undefined); assert.deepEqual(d.fragment.targets, [{ format: 'rgba16float' }]); assert.deepEqual(d.primitive, { topology: 'triangle-list' }); assert.equal(d.layout.bindGroupLayouts[1], null);
});
test('one the card refuses does not stop the rest', async () => { const { device } = rig('b'); const r = await preparePipelines(device, list); assert.deepEqual([r.done, r.failed, r.held.length], [3, 1, 3]); });
test('the player goes on: nothing new is begun', async () => {
  const { made, device } = rig(), ac = new AbortController(); const r = await preparePipelines(device, list, { at: 1, signal: ac.signal, onProgress: () => ac.abort() }); assert.equal(r.done, 1); assert.equal(made.render.length, 1);
});
test('an empty list is done at once', async () => { assert.deepEqual(await preparePipelines(rig().device, { texts: [], pipes: [] }), { done: 0, failed: 0, all: 0, held: [] }); });
