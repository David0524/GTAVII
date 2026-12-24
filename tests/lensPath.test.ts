import test from 'node:test';
import assert from 'node:assert/strict';
import { lensPath, lintAll } from '../tools/ui/cineLint';
import type { Cutscene } from '../src/cinematics/schema';
const scene = (keys: object[], sees: object[]) => ({ id: 'cut.t', shots: [{ id: 's1', type: 'wide', durationSec: 9, camera: { keys, sees } }] }) as unknown as Cutscene;
test("M1's old crane, which ended over the park's trees with Fifth Avenue behind them, is caught", () => {
  const old = [{ t: 0, pos: [196, 112, -338], look: [8.52, 40, -15.59], lensMm: 35 }, { t: 5, pos: [150, 82, -268], look: [2.96, 26, -13.29], lensMm: 35 }, { t: 9, pos: [96, 22, -178], look: [0.35, 11, -25.75], lensMm: 35 }];
  assert.ok(lensPath(scene(old, [{ at: [-18, 1, -100], name: 'Fifth Avenue', from: 8 }])).some((i) => /leaves|tree/.test(i.text)));
});
test('a lens in a crown, a subject behind the lens and one out of frame are each named', () => {
  const T = (pos: number[], look: number[], at: number[]) => lensPath(scene([{ t: 0, pos, look, lensMm: 35 }], [{ at, name: 'it' }])).map((i) => i.text).join('; ');
  assert.match(T([1, 14, -182], [0, 10, -100], [0, 10, -100]), /in the tree/); assert.match(T([0, 2, -120], [0, 2, -60], [0, 2, -140]), /behind the lens/); assert.match(T([0, 2, -120], [0, 2, -60], [60, 2, -118]), /out of frame/);
});
test('every staged street scene keeps its lens clear and its subjects in frame', () => { for (const [id, L] of Object.entries(lintAll())) assert.deepEqual(L.filter((i) => i.rule === 'lens path' as never).map((i) => `${id} ${i.shot}: ${i.text}`), []); });
