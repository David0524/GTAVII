# Step 1: street lamps with shadows. State on December 30, 2026

**First A/B:** `shots/engine/step1/lead_2230_one.png` and `_two.png`, 960x540, Fifth at W 23rd, 22:30, critic's camera. One page, one frozen moment, same people and cars; only the lamp shadows differ. Which is which is known to oversight, not written here, so that it can be judged blind. (`detail_...jpg` gives it away.)

**The pair to judge:** `lead_2230_1080_one.png` and `_two.png`, 1920x1080, same moment. Its order was drawn by lot and need not be that of the small pair.

**My own verdict: right, but small in this view.** At full size 0.6% of the pixels change by more than 4 of 255 (the 1.5% first reported came from the small pair and held other differences too). People, posts and the taxi now have a shadow under the lamp; some light behind houses is gone. The large faults of this picture are others: white rooms, flat light from the shop windows, no mirrors.

| Condition | State |
|---|---|
| Only the few lamps that reach a pixel | met: the four of its 8 m cell, as before |
| All maps in one array texture | met: one texture more in the world's materials |
| No light through walls | checked at **one** crossing of ten, 8 lamps, 4,000 points each, against the physics: no light through a house wall. 23 points of some 580 behind houses are lit: those I looked at lie behind corner shops with glass on both streets, or at a wall's face beside the lamp's own post |
| No visible pop | not tested. By design a map fades in within 0.7 s and changes hands only when dark |
| Memory | High: 28 layers of 1024 x 1024 and a work layer, 62 MB. Ultra 74 MB, Medium 8 MB (computed) |
| Frame time | **open.** Five pairs at 192x108: median 3,539 ms with, 3,361 without, single readings from 1,705 to 3,907. Too few and too uneven to say anything |
| Complete scene | TIMING's rule, all zero three times running, on WebGPU (the bench refuses the fallback) |
| Low and WebGL2 | keep the old lamps |
| Lamp color and strength | unchanged on purpose, so that the pair shows shadows alone |

**Found on the way:** the first maps were drawn before the houses had arrived, so nine tenths of the light went through them. The picture did not show it; the check against the physics did. Maps are now drawn again whenever houses come or go.

**Next:** a fresh start with the redraw fix, nine more crossings, a drive for pops, timing with enough pairs.

Bench: `tools/engine/bench.ts` (stays open, short commands), `leaks.js`, `pairs.js`, `freeze.js`, `fastcard/`.
