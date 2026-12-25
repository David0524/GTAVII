import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardShaderOutputs, outputsOf } from '../src/render/shaderOutputs';

const wgsl = (n: number) => `struct VaryingsStruct { @location( 0 ) a : vec3<f32>, @location( 1 ) b : vec3<f32> };\nstruct OutputStruct {\n${Array.from({ length: n }, (_, i) => `@location(${i}) o${i} : vec4<f32>`).join(',\n')}\n};\n@fragment fn main( @location( 0 ) a : vec3<f32> ) -> OutputStruct {}`;
/** three's renderer as far as it matters: a state is built with the MRT set the renderer has at that moment */
function fake() {
  const data = new Map<object, any>(), r: any = { mrt: null, getMRT: () => r.mrt, built: 0, deleted: 0 };
  r._nodes = { get: (o: object) => { let d = data.get(o); if (!d) data.set(o, (d = {})); return d; }, getForRender: (ro: any) => (r._nodes.get(ro).nodeBuilderState ??= (r.built++, { fragmentShader: wgsl(r.mrt ? 2 : 1) })) };
  r._geometries = { deleteNodeAttributes: (ro: any) => { r._nodes.getForRender(ro); r.deleted++; } };
  return r;
}
const M = {}, ro = (two = true) => ({ material: { type: 'MeshStandardNodeMaterial' }, object: { name: 'ext_shopglass' }, context: { textures: two ? [1, 2] : [1], mrt: two ? M : null } });

test('counts color outputs, not varyings, in WGSL and GLSL', () => {
  assert.equal(outputsOf(wgsl(1)), 1); assert.equal(outputsOf(wgsl(2)), 2);
  assert.equal(outputsOf('in vec3 v;\nlayout(location = 0) out vec4 a;\nlayout( location = 1 ) out vec4 b;'), 2);
});
test('disposing the geometry of a mesh that never had a shader builds none', () => {
  const r = fake(), g = guardShaderOutputs(r), a = ro(), b = ro();
  r._geometries.deleteNodeAttributes(a); assert.equal(r.built, 0); assert.equal(g.spared, 1);
  r.mrt = M; r._nodes.getForRender(b); r.mrt = null; r._geometries.deleteNodeAttributes(b);
  assert.equal(r.deleted, 1, 'one that had a shader is released as before'); assert.equal(g.wrong.length, 0);
});
test('a shader with fewer outputs than its pass has targets is named once', () => {
  const r = fake(), said: string[] = [], g = guardShaderOutputs(r, (m) => said.push(m)), a = ro();
  r._nodes.getForRender(a); r._nodes.getForRender(a); r._nodes.getForRender(ro(false));
  assert.deepEqual(g.wrong, [{ material: 'MeshStandardNodeMaterial', object: 'ext_shopglass', outputs: 1, targets: 2, mrt: 'other' }]);
  assert.equal(said.length, 1); assert.match(said[0], /writes 1 of 2 targets \(built outside its pass\)/);
});
