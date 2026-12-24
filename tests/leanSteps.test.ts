import test from 'node:test';
import assert from 'node:assert/strict';
import { installLeanDraw } from '../src/render/leanDraw';

/**
 * three points its one node frame at the object before every preparation step. A step may itself render (Ultra's normals
 * pre-pass) and leave the frame on its own camera: the next step (placing the shadow cascades) must not see that camera,
 * and a shared value the inner render changed must be made again for the outer one.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
test('each preparation step sees its own object and camera, and shared values survive a nested render', () => {
  const frame: any = { renderId: 1, camera: null, object: null, updateBeforeNode(n: any) { n.step(frame); }, updateNode(n: any) { n.update(frame); } };
  const uniform: any = { value: null, groupNode: { name: 'object', shared: false } }, sent: any[] = [];
  const shared: any = { getUpdateType: () => 'render', constructor: { type: 'CameraValue' }, update: (f: any) => { uniform.value = f.camera; } };
  const R: any = {
    _nodes: { nodeFrame: frame, getNodeFrameForRender(ro: any) { frame.camera = ro.camera; frame.object = ro.object; return frame; }, updateBefore() { /* */ }, updateAfter() { /* */ } },
    _bindings: { getForRender: (ro: any) => ro.getBindings(), updateForRender(ro: any) { sent.push([ro.object.id, uniform.value]); }, _update() { sent.push(['own', uniform.value]); } },
    _geometries: { updateForRender() { /* */ } }, _attributes: { disposeVersion: 0, has: () => true, get: () => ({}), update() { /* */ } }, _pipelines: {}, backend: { isWebGPUBackend: false }, _objects: {},
  };
  Object.setPrototypeOf(R, { _renderObjectDirect() { /* */ } });
  const L = installLeanDraw(R, {}), seen: unknown[] = [];
  const make = (id: number, camera: string, state: any) => { const g: any[] = [{ bindings: [{ groupNode: uniform.groupNode, isNodeUniformsGroup: true, uniforms: [{ nodeUniform: { name: 'cam', node: uniform, get value() { return uniform.value; } } }] }] }];
    return { object: { id, matrixWorld: { elements: new Array(16).fill(0) } }, camera, material: {}, getNodeBuilderState: () => state, getBindings: () => g, getAttributes: () => EMPTY, getIndex: () => null, getVertexBuffers: () => EMPTY }; };
  const EMPTY: any[] = [], bare = { updateNodes: [shared], updateBeforeNodes: [], updateAfterNodes: [] }, innerState = { updateNodes: [shared], updateBeforeNodes: [], updateAfterNodes: [] };
  const nested = () => { const id = frame.renderId; frame.renderId = ++ids; L.prepare(make(99, 'inner camera', innerState) as any); frame.renderId = id; }; let ids = 1;
  const steps = { updateNodes: [shared], updateAfterNodes: [], updateBeforeNodes: [{ getUpdateBeforeType: () => 'render', step: nested }, { getUpdateBeforeType: () => 'render', step: (f: any) => seen.push(f.camera) }] };
  const first = make(1, 'outer camera', bare), again = make(2, 'outer camera', bare);
  L.prepare(first as any); L.prepare(make(3, 'outer camera', steps) as any); L.prepare(again as any);
  assert.deepEqual(seen, ['outer camera'], 'the step after a nested render works with the outer camera');
  for (const [id, cam] of sent) assert.equal(cam, id === 99 ? 'inner camera' : 'outer camera', `object ${id}`);
  assert.ok(sent.some(([id]) => id === 2) && sent.some(([id]) => id === 99));
});
