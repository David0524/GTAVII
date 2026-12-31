import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { streetPlan } from '../src/vegetation/streetPlan';

test('street trees: every pit has one state, the same each time; few are healthy', () => {
  const trees = JSON.parse(fs.readFileSync('public/data/parks.json', 'utf8')).trees as number[][], street = trees.filter((t) => t[2] < 13 && !(t[0] === -441.6 && t[1] === -899.4)); // W 34th's south side had none
  const a = streetPlan(trees); assert.equal(a.length, street.length); assert.deepEqual(a, streetPlan(trees));
  const share = (s: string) => a.filter((p) => p.state === s).length / a.length;
  for (const [s, lo, hi] of [['gone', 0.1, 0.23], ['empty', 0.05, 0.16], ['dead', 0.04, 0.13], ['young', 0.17, 0.32], ['tired', 0.33, 0.52]] as const) assert.ok(share(s) >= lo && share(s) <= hi, `${s} ${share(s).toFixed(2)}`);
  a.forEach((p, i) => { assert.ok(p.h < 13 && p.h > 3, `height ${p.h}`); assert.equal(p.x, street[i][0]); });
});
