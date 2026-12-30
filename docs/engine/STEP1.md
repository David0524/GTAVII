# Step 1: street lamps with shadows. State on December 30, 2026

**First A/B:** `shots/engine/step1/lead_2230_one.png` and `_two.png`, 960x540, Fifth at W 23rd, 22:30, critic's camera. One page, one frozen moment, same people and cars; only the lamp shadows differ. Which is which is known to oversight, not written here, so that it can be judged blind. (`detail_...jpg` gives it away.)

**The pair to judge:** `lead_2230_1080_one.png` and `_two.png`, 1920x1080, same moment. Its order was drawn by lot and need not be that of the small pair.

**My own verdict: right, but small in this view.** At full size 0.6% of the pixels change by more than 4 of 255 (the 1.5% first reported came from the small pair and held other differences too). People, posts and the taxi now have a shadow under the lamp; some light behind houses is gone. The large faults of this picture are others: white rooms, flat light from the shop windows, no mirrors.

| Condition | State |
|---|---|
| Only the few lamps that reach a pixel | met: the four of its 8 m cell, as before |
| All maps in one array texture | met: one texture more in the world's materials |
| No light through walls | **met.** Ten crossings by lot (`tools/engine/crossings.json`), 8 lamps each, 307,623 points against the physics, 5,594 behind walls, 52 of them lit. Nine crossings: every lit point listed lies 1 to 5 m inside a ground floor, where lamplight falls through shop glass. Crossing 9: 8 points on open ground beside house 2560, whose outline ends in a sharp corner while the drawn house has it cut off; the light passes through 0.7 to 1.2 m of that missing tip. Crossing 8 was one front short of complete |
| No visible pop | houses: met in the replay of a walk, a drive at 50 and at 100 km/h with the city's real lamps at 60 frames a second (`tools/engine/drive.mts`): largest step 2.5% a frame, and on foot or at 50 km/h no lamp nearer than 48 m comes or goes. **People and cars did jump**, 13 to 18 m from the eye; they fade now, 4.2% a frame at most (6e3f6b37c). Not seen on a real screen |
| Memory | High: 28 layers of 1024 x 1024 and a work layer, 62 MB. Ultra 74 MB, Medium 8 MB (computed) |
| Frame time | **open.** Five pairs at 192x108: median 3,539 ms with, 3,361 without, single readings from 1,705 to 3,907. Too few and too uneven to say anything |
| Complete scene | TIMING's rule, all zero three times running, on WebGPU (the bench refuses the fallback) |
| Low and WebGL2 | keep the old lamps |
| Lamp color and strength | unchanged on purpose, so that the pair shows shadows alone |

**Found on the way, second:** three draws only the back of a wall for shadows. The back of a big building lies outside a lamp's 24 m, so towers were missing: 530 of 825 points behind walls were lit at the first crossing by lot, 11 after the fix (0cff2c408).

**Found on the way, first:** the first maps were drawn before the houses had arrived, so nine tenths of the light went through them. The picture did not show it; the check against the physics did. Maps are now drawn again whenever houses come or go.

**Look critic, blind (December 30):** the version with shadows is better, clearly, once found; at a glance no difference. Asked for: shadows softer toward their end (done in d83130398, not judged), a view from 3 m up and one toward people under the lamp. The pair was 2.5 times too bright, because the bench did not wait for the baked light; the next one does.

**The pairs to judge now:** `shots/engine/step1/pairs/{side,high,lead}_{A,B}.png`, 1920x1080, build 6e3f6b37c, softer shadow ends, with the baked light in at last. `side`: on the sidewalk, toward people under a lamp; `high`: the critic's corner from 3 m up; `lead`: the critic's camera. The order was drawn by lot for each view. Pixels changed by more than 4 of 255: side 1.20%, high 1.03%, lead 0.69%.

**Look critic, blind (December 30), all three pairs:** the version with shadows is better every time: `side` and `high` at a glance, `lead` on second look; the softness toward the end is right now. (With shadows: side A, high B, lead B.) Still wrong:
| | |
|---|---|
| The taxi's shadow is nearly black with a sharp corner | the middle of the road has hardly any light but the lamp's until step 2 brings the windows; look again then |
| Shadows on the sidewalk are brown against greenish concrete | right in kind: what is left there is shop light. The shader multiplies the lamp's share only |
| The crate floats a finger's width | level ground was offset by 10 to 15 cm; now by one or two |
| No shadow: carton, garbage bags, far parked cars, steel hoop | open |

**Next:** TIMING's figures, the bags. Asked for later: lamp shadows on a wet street at 22:30.
