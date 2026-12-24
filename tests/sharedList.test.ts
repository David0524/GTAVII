import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { installRecordedDraws } from '../src/render/recordedDraws';

/**
 * Ultra draws the scene twice a frame with one scene and camera: a normals pre-pass runs inside the colour pass, and three
 * gives both the same render list, re-filling its items while the outer pass still walks them. A command recorded for one
 * pass must never be replayed in the other (their targets differ: WebGPU refuses the whole pass).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
test('passes that share one render list replay only their own commands', () => {
  const data = new WeakMap<object, any>(), get = (o: any) => { let d = data.get(o); if (!d) data.set(o, (d = {})); return d; };
  const ctxs = { colour: { name: 'colour' } as any, normals: { name: 'normals' } as any }, ran: Record<string, number> = { colour: 0, normals: 0 }, normal: Record<string, number> = { colour: 0, normals: 0 };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100), mat = new THREE.MeshBasicMaterial();
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(), mat); m.position.set(i - 6, 0, -20); m.name = `m${i}`; scene.add(m); }
  let recording: any = null, renderId = 0; const ros = new Map<string, any>(), pipeline = {}, state = {};
  const R: any = {
    info: { frame: 0, update() { /* */ } }, sortObjects: true, opaque: true, contextNode: { id: 1 }, _currentRenderBundle: null, _nodes: { nodeFrame: { renderId: 0 }, updateAfter() { /* */ } },
    _attributes: { disposeVersion: 0, has: () => true }, _pipelines: { updateForRender() { /* */ } }, _renderObjectDirect() { /* */ }, _renderObjects() { throw new Error('the lane is off'); },
    backend: { isWebGPUBackend: true, get, beginBundle(c: any) { recording = c; }, finishBundle(c: any, key: any) { assert.equal(recording, c); get(key).bundleGPU = { for: c.name }; recording = null; }, draw(ro: any, info: any) { info.update(ro.object, 36, 1); } },
  };
  R._handleObjectFunction = R._renderObjectDirect;
  let nested: (() => void) | null = null;
  const lean: any = { on: true, drawn: null, fail: (e: unknown) => { throw e; }, prepare: () => { const f = nested; nested = null; f?.(); return false; } };
  const D = installRecordedDraws(R, lean), lane = R.drawingPipeline; lane.renderer = R;
  const list: any = { items: [] as any[], n: 0, opaque: [] as any[], transparent: [] as any[], lightsNode: {}, begin() { this.n = 0; this.opaque.length = 0; this.transparent.length = 0; }, finish() { /* */ }, pushLight() { /* */ },
    push(object: any, geometry: any, material: any, groupOrder: number, z: number, group: any, clippingContext: any) { const it = (this.items[this.n++] ??= {}); Object.assign(it, { object, geometry, material, groupOrder, z, group, clippingContext }); this.opaque.push(it); } };
  const pass = (ctx: any, inner: (() => void) | null) => {
    const was = [R._currentRenderContext, R._nodes.nodeFrame.renderId, R._currentRenderObjectFunction]; R._currentRenderContext = ctx; R._nodes.nodeFrame.renderId = ++renderId;
    get(ctx).currentPass = { executeBundles(b: any[]) { for (const x of b) { assert.equal(x.for, ctx.name, 'a command from the other pass'); ran[ctx.name]++; } } };
    lane.begin(cam, ctx); lane.beginRenderList(list); lane.project(scene, cam, 0, list, null); lane.finishRenderList(list);
    R._currentRenderObjectFunction = (o: any) => {
      const f = nested; nested = null; f?.(); normal[ctx.name]++;
      const k = `${ctx.name}/${o.name}`, bind: any[] = [], ro = ros.get(k) ?? { object: o, material: mat, context: ctx, pipeline, lightsNode: list.lightsNode, group: null, clippingContext: null, getBindings: () => bind, getVertexBuffers: () => [], getIndex: () => null, getDynamicCacheKey: () => 1, getNodeBuilderState: () => state }; ros.set(k, ro);
      lean.drawn(ro, scene);
    };
    nested = inner; R._renderObjects(list.opaque, cam, scene, list.lightsNode); nested = null;
    [R._currentRenderContext, R._nodes.nodeFrame.renderId, R._currentRenderObjectFunction] = was;
  };
  cam.updateMatrixWorld(); scene.updateMatrixWorld();
  for (let f = 0; f < 12; f++) { R.info.frame++; pass(ctxs.colour, () => pass(ctxs.normals, null)); }
  assert.equal(D.stats.late, 0); assert.ok(ran.colour >= 60 && ran.normals >= 60, `both passes replayed (${ran.colour}, ${ran.normals})`);
  assert.equal(ran.colour + normal.colour, 144, 'every object drawn in every colour pass'); assert.equal(ran.normals + normal.normals, 144, 'and in every pre-pass');
  // someone waits to see two of them drawn (engine/nearStreet.ts): those take the normal path, where the wait is ticked off, and are replayed again after it
  const watched = scene.children.slice(0, 2), wait = new Map<object, unknown>(watched.map((m) => [m, 0])); D.awaited = () => wait;
  const before = { ...normal }, late = D.stats.late; R.info.frame++; pass(ctxs.colour, null); assert.equal(normal.colour - before.colour, 2, 'the two waited for, and only they, are drawn normally');
  D.awaited = () => null; R.info.frame++; pass(ctxs.colour, null); assert.equal(normal.colour - before.colour, 2, 'their records are kept'); assert.equal(D.stats.late, late);
});
