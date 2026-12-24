import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { frameStateGuard } from '../src/render/frameState';

/** The parts of three's renderer the guard touches; begin/finish as in Renderer._beginPreCompile/_finishPreCompile. */
function fake() {
  type C = { renderTarget: unknown; outputRenderTarget: unknown; mrt: unknown };
  const r = {
    t: null as unknown, m: null as unknown, _callDepth: -1, _precompilationState: null as C | null,
    getRenderTarget: () => r.t, setRenderTarget: (t: unknown) => { r.t = t; }, getMRT: () => r.m, setMRT: (m: unknown) => { r.m = m; },
    _beginPreCompile(s: C) { r.t = s.renderTarget; r.m = s.mrt; r._callDepth++; r._precompilationState = s; },
    _finishPreCompile() { const s = r._precompilationState!; r.t = s.outputRenderTarget; r.m = s.mrt; r._callDepth--; r._precompilationState = null; },
  };
  return r;
}
const pass = { texture: { name: 'output' } }, mrt = {}, C = { renderTarget: pass, outputRenderTarget: pass, mrt };

test("three still has the internals the guard relies on", () => {
  const p = (THREE.WebGPURenderer.prototype as unknown as Record<string, unknown>);
  for (const k of ['_beginPreCompile', '_finishPreCompile']) assert.equal(typeof p[k], 'function', k);
});
test('a compile started on the scene pass target leaves nothing set when it yields', () => {
  const r = fake(), log: string[] = [], g = frameStateGuard(r as unknown as THREE.WebGPURenderer, (m) => log.push(m));
  r._beginPreCompile(C); r._finishPreCompile();
  assert.equal(r.t, null); assert.equal(r.m, null);
  g.draw(() => undefined); assert.deepEqual([g.stats.target, log.length], [0, 0]);
});
test('a frame drawn while a compile waits has clean state, and the compile gets its own back', () => {
  const r = fake(), g = frameStateGuard(r as unknown as THREE.WebGPURenderer, () => undefined);
  r._beginPreCompile(C);
  g.draw(() => assert.deepEqual([r.t, r.m, r._callDepth], [null, null, -1]));
  assert.deepEqual([r.t, r.m, r._callDepth, r._precompilationState], [pass, mrt, 0, C]); assert.equal(g.stats.paused, 1);
});
test('state left by a pass that threw is reset before the next frame', () => {
  const r = fake(), log: string[] = [], g = frameStateGuard(r as unknown as THREE.WebGPURenderer, (m) => log.push(m));
  r.t = pass; r.m = mrt; r._callDepth = 1;
  g.draw(() => assert.deepEqual([r.t, r.m, r._callDepth], [null, null, -1])); assert.equal(log.length, 2);
});
