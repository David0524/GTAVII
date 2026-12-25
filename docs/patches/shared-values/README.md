# Shared values and still buffers, for claude/integration-74 at 7784d54da

**12-25: both savings are in claude/integration-74 (7e2461348). Take 0001 here on top: it repairs a mistake of mine.**

The skin's eye light, catch light and key light are set by `onBeforeRender`, while a pass is being drawn. The shared group is written by then, so with my patch they came one picture late, and wrong in a one-off portrait. Engine found it (b6d732258) and I missed it: my picture checks had the people hidden. The patch makes those seven values per object again. I read every other `onBeforeRender` in 7e2461348: none sets a shared value.

**Check for new steps:** `npx tsx tools/perf/unmarked.ts --dist=dist` (on claude/fifteen-x-74) finds instance data that changes without `needsUpdate`. 7e2461348 with 0001: 792,000 checks of 105 kinds, Low and High, none found. `--proof` shows that it catches one.

**0002: the street-lamp list is skipped while the lamps are off.** Every pixel of nearly every material read nine entries and summed four lamps, and by day the result was exactly zero. `If(enabled > 0.5 and on > 0)`.
- Picture: on the code before the change, the field switched on or off by day gives the same picture to the last bit (8 views, Low and High, WebGL2). At dusk and at night nothing changes: the same code runs.
- Time, software renderer, 7e2461348 with 0001 against the same with 0002: Low by day **-5.8%** a frame (range -6.8 to -2.2), night as control -2.5% (-6.8 to 0), so about 3 to 6%. High by day -2.7% (-4.4 to +1.6): no clear gain.

What the two savings were:

| patch | what |
|---|---|
| (in) | clock, sun, night, wind, blackout values kept once a frame instead of once per object (same as fifteen-x/v3/0001) |
| (in) | the same for haze, cloud shadow, wetness, lightning and the lamp list; and instance data marked "dynamic" goes up only when it changed (`src/render/stillTables.ts`, `?stilltables=0` turns that part off) |

**Rule for new code:** a value set once a frame and read by many materials is `frameUniform()`, not `uniform()`. An instanced buffer that changes sets `needsUpdate = true`, as three asks anyway.

## Gain: main thread, draws dropped, WebGL2, standing at four places, no profiler
| | base | with both | change |
|---|---|---|---|
| Low, day / night (db0df99ac) | 8.9 / 10.0 ms | 7.9 / 8.6 | **-10% / -10%** (9 to 12) |
| High, day / night (db0df99ac) | 27.1 / 29.4 | 25.4 / 28.4 | **-6% / -4%** (1 to 7.5) |

Medians; percentages pose by pose, 95% range in brackets. One run each. Low on 029681ec6 against 9.4: standing 11-12% less than 9.4, walking 4-12% less.

| per frame, standing | Low 029681ec6 | with both | High 029681ec6 | with both |
|---|---|---|---|---|
| draws | 224 | 221 | 477 | 477 |
| per-object values | 7,895 | 3,419 | 16,901 | 9,165 |
| writes | 566 | 150 | 1,040 | 705 |
| KB sent | 814 | 110 | 1,318 | 238 |

## Checked
- **Pictures on 029681ec6:** six sets of two views (Low and High WebGL2 at noon and in rain, High WebGPU in rain and at night), old, new and old again from separate starts, the shared values copied from the first start. New against old differs about as much as old against old (steam, rain). In WebGPU rain the first old start drew a black street, so there new is compared with the second old one: largest step 8 of 255.
- **Unmarked changes:** 348,000 checks of 95 kinds of instanced buffer, Low and High, in rain, at four hours: none changed without `needsUpdate`.
- Type check; `tests/stillTables.test.ts`.

## Not checked
Pictures on 7784d54da itself, driving, gunfire, a real graphics card. The full test suite on 7784d54da is still running.
