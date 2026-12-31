import { test } from 'node:test'; import assert from 'node:assert/strict';
import { judge, nameOf } from '../tools/integration/refused';
const L = 'renderPipeline_veh-shared-signs_416', ANEW = '[asyncLinks] veh-shared-signs: built anew for 3 objects';
test('a refused pipeline passes only when known, refused once and built anew', () => {
  assert.equal(nameOf(L), 'veh-shared-signs'); assert.deepEqual(judge([], []).bad, []);
  assert.deepEqual(judge([L], [ANEW]).bad, []); assert.deepEqual(judge([L], ['[asyncLinks] veh-shared-signs: nobody draws with it any more']).bad, []);
  assert.equal(judge([L], []).bad.length, 1); assert.equal(judge([L, 'renderPipeline_veh-shared-signs_417'], [ANEW]).bad.length, 1);
  assert.equal(judge(['renderPipeline_ext_brick_9'], ['[asyncLinks] ext_brick: built anew for 1 objects']).bad.length, 1);
  assert.match(judge([L], [ANEW]).text, /refused pipelines: 1, built anew: veh-shared-signs/);
});
