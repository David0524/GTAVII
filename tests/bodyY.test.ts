/** Where a fighter is drawn: seen in Penn Station, not on the street above it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyY } from '../src/engine/CombatantBodies';

test('a fighter under the street is drawn where he fights (M27 lockers, M32 concourse)', () => { assert.equal(bodyY(-7.7, 0.2), -7.7); assert.equal(bodyY(-2.9, 0.1), -2.9); });
test('sunk a little into the sidewalk he is lifted out; upstairs he stays upstairs', () => { assert.equal(bodyY(0.05, 0.2), 0.2); assert.equal(bodyY(71, 0.2), 71); });
