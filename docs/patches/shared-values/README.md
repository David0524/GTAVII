# Shared values and still buffers, for claude/integration-74 at 7784d54da

| patch | what |
|---|---|
| 0001 | clock, sun, night, wind, blackout values kept once a frame instead of once per object (same as fifteen-x/v3/0001) |
| 0002 | the same for haze, cloud shadow, wetness, lightning and the lamp list; and instance data marked "dynamic" goes up only when it changed (`src/render/stillTables.ts`, `?stilltables=0` turns that part off) |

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
