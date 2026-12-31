# What merges dropped: the player's controls (December 31, 2026)

Two controls had been lost without a test noticing: F out of a car (gameplay's 82a797134; never in this branch) and climbing a ladder (this branch, 4ce397cad only).
So every merge since December 23 that reaches this branch was read again: 408 merges, 943 merged versions of src/main.ts, src/input, src/player, Driving.ts, Ladders.ts and OrbitCamera.ts.

| found | lines | why |
|---|---|---|
| ladders | 6 | merge 85b76fedf (12-30, the crowd's 6b19e6c30) kept taking hold and dropped climbing. Repaired in 622bbc71a |
| rewritten in place by the owner | 173 | nearly all names of the old line stand in one line of today's file |
| replaced by newer code, read one by one | 69 | 41 of them from crowd's a65cf4eee, which joined a base from before December 23: gloves-off fists and reload now go through gameplay's `combat`, changing the lead through `changeLead`, the spawn wait through `ready/landed/lost`, haze, look, baked light, lamps and obstacles through their owners' later versions |

**From now on, for every step:** `python3 tools/integration/lostLines.py <merge>` is read before the tests; the New Game check gets into a car, out with F, up a ladder and off it; and the hands run (every control of the player, by real keys, WebGL2 Low) has to be green before a build is named.
