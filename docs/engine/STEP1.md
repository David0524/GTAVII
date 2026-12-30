# Step 1: street lamps with shadows. State on December 30, 2026

**First A/B:** `shots/engine/step1/lead_2230_one.png` and `_two.png`, 960x540, Fifth at W 23rd, 22:30, critic's camera. One page, one frozen moment, same people and cars; only the lamp shadows differ. Which is which is known to oversight, not written here, so that it can be judged blind. (`detail_...jpg` gives it away.)

**The pair to judge:** `lead_2230_1080_one.png` and `_two.png`, 1920x1080, same moment. Its order was drawn by lot and need not be that of the small pair.

**My own verdict: right, but small in this view.** At full size 0.6% of the pixels change by more than 4 of 255 (the 1.5% first reported came from the small pair and held other differences too). People, posts and the taxi now have a shadow under the lamp; some light behind houses is gone. The large faults of this picture are others: white rooms, flat light from the shop windows, no mirrors.

| Condition | State |
|---|---|
| Only the few lamps that reach a pixel | met: the four of its 8 m cell, as before |
| All maps in one array texture | met: one texture more in the world's materials |
| No light through walls | **ten crossings by lot** (`tools/engine/crossings.json`), 8 lamps each, some 314,000 points against the physics, 5,594 of them behind walls. Nine pass: every lit point listed lies 1 to 5 m inside a ground floor, where lamplight falls through shop glass. Crossing 9 (-28, -200): 8 points on open ground behind the corner of house 2560, being looked into. Crossing 8 was not quite complete (one front still to be set) |
| No visible pop | not tested. By design a map fades in within 0.7 s and changes hands only when dark |
| Memory | High: 28 layers of 1024 x 1024 and a work layer, 62 MB. Ultra 74 MB, Medium 8 MB (computed) |
| Frame time | **open.** Five pairs at 192x108: median 3,539 ms with, 3,361 without, single readings from 1,705 to 3,907. Too few and too uneven to say anything |
| Complete scene | TIMING's rule, all zero three times running, on WebGPU (the bench refuses the fallback) |
| Low and WebGL2 | keep the old lamps |
| Lamp color and strength | unchanged on purpose, so that the pair shows shadows alone |

**Found on the way, second:** three draws only the back of a wall for shadows. The back of a big building lies outside a lamp's 24 m, so towers were missing: 530 of 825 points behind walls were lit at the first crossing by lot, 11 after the fix (0cff2c408).

**Found on the way, first:** the first maps were drawn before the houses had arrived, so nine tenths of the light went through them. The picture did not show it; the check against the physics did. Maps are now drawn again whenever houses come or go.

**Look critic, blind (December 30):** the version with shadows is better, clearly, once found; at a glance no difference. Asked for: shadows softer toward their end (done in d83130398, not judged), a view from 3 m up and one toward people under the lamp. The pair was 2.5 times too bright, because the bench did not wait for the baked light; the next one does.

**Next:** crossing 9, the new pictures, a drive for pops, TIMING's figures.

Bench: `tools/engine/bench.ts` (stays open, short commands), `leaks.js`, `pairs.js`, `freeze.js`, `fastcard/`.
