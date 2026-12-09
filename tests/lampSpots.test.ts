import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nearestLamps, stepSlots, type SpotSlot } from '../src/render/lampSpots';
import type { Lamp } from '../src/world/lampField';

const lamp = (x: number, z: number): Lamp => ({ x, y: 8.38, z, ax: 1, az: 0, kind: 0, jitter: 0 });

test('picks the nearest lamps within reach, nearest first', () => {
    const lamps = [lamp(30, 0), lamp(5, 0), lamp(-12, 0), lamp(200, 0), lamp(0, 2)];
    assert.deepEqual(nearestLamps(lamps, 0, 0, 3), [4, 1, 2]);
    assert.deepEqual(nearestLamps(lamps, 0, 0, 8), [4, 1, 2, 0]); // 200 m is out of reach
});

test('crossfades: a slot fades out before it takes a new lamp, and the total never pops', () => {
    const slots: SpotSlot[] = [{ id: -1, fade: 0 }, { id: -1, fade: 0 }];
    stepSlots(slots, [7, 9], 0.1);
    assert.deepEqual(slots.map((s) => s.id).sort(), [7, 9]);
    for (let i = 0; i < 10; i++) stepSlots(slots, [7, 9], 0.1);
    assert.ok(slots.every((s) => s.fade === 1));
    // the camera moves: 9 is no longer wanted, 4 is
    stepSlots(slots, [7, 4], 0.1);
    const s9 = slots.find((s) => s.id === 9)!;
    assert.ok(Math.abs(s9.fade - 0.7) < 1e-6);
    assert.ok(!(slots.some((s) => s.id === 4))); // not handed over while still lit
    for (let i = 0; i < 4; i++) stepSlots(slots, [7, 4], 0.1);
    assert.deepEqual(slots.map((s) => s.id).sort(), [4, 7]);
    assert.ok(slots.find((s) => s.id === 4)!.fade < 0.5); // and it fades in from dark
});
