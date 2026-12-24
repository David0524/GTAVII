import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { REVISION } from 'three/webgpu';
import { LEAN_REVISION, leanFault } from '../src/render/leanDraw';

/**
 * src/render/leanDraw.ts and recordedDraws.ts replace some of three's internals at run time. They were written against
 * these exact files. If this fails, three changed: re-read the named file against the overrides, repeat the exact picture
 * comparison (docs/perf/RECORDED_DRAWS.md), and only then update the hash.
 */
const FILES: Record<string, string> = {
  'renderers/common/Renderer.js': '4750ca9783cbb27c',
  'renderers/common/RenderObject.js': 'd4ccf0f7456f97bd',
  'renderers/common/RenderObjects.js': '54db3ca382d92c8f',
  'renderers/common/RenderList.js': 'adcc5ece6ea07d11',
  'renderers/common/StandardDrawingPipeline.js': 'afd0d3790b5b2fd4',
  'renderers/common/Bindings.js': '96e8a398f5d05216',
  'renderers/common/Attributes.js': '439a777d474a29de',
  'renderers/common/Geometries.js': '6ec2aee73d876e97',
  'renderers/common/Pipelines.js': '8e0211c2bb075ac3',
  'renderers/common/UniformsGroup.js': '188f4e64e693ccfa',
  'renderers/common/nodes/NodeManager.js': '26c79ce18dc58403',
  'renderers/common/nodes/NodeBuilderState.js': '81c047a34d080b22',
  'nodes/core/NodeFrame.js': '4048e1d55a262f3d',
  'nodes/core/UniformNode.js': '76cd5f198a7392d8',
  'nodes/accessors/ReferenceNode.js': 'd648b95d996960bd',
  'nodes/accessors/MaterialReferenceNode.js': 'c9ea1771ddc8db6b',
  'nodes/accessors/ModelNode.js': '98fdeb4ea5315a08',
  'renderers/webgpu/WebGPUBackend.js': 'f854f39a7c74e7d2',
  'renderers/webgpu/utils/WebGPUBindingUtils.js': '672012285ccdc7b7',
  'core/Object3D.js': '5cd0ab0914f006ad',
};
test('three is the release the draw overrides were written for', () => {
  assert.equal(REVISION, LEAN_REVISION);
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { dependencies: Record<string, string> };
  assert.match(pkg.dependencies.three, /^\d+\.\d+\.\d+$/, 'three must stay pinned to one exact version');
});
for (const [f, h] of Object.entries(FILES)) test(`three/${f} is unchanged`, () => {
  assert.equal(createHash('sha256').update(readFileSync(new URL(`../node_modules/three/src/${f}`, import.meta.url))).digest('hex').slice(0, 16), h);
});
test('another release or a missing function keeps three\'s own path', () => {
  assert.match(leanFault({}, '188') ?? '', /r188/);
  assert.match(leanFault({}, LEAN_REVISION) ?? '', /renderer\._renderObjectDirect/);
});
