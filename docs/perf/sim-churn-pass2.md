# Sim Low churn, pass 2 (9b2ad8ba on d1afd3c7)

Method:
- `run.ts --quality=low --heap --no-trace`, seed 1974, fixed route.
- CDP sampling heap profiler with collected objects included, from the first play phase to the end of the route.
- Both runs cover the same 137–138 s of play (382 and 385 frames).
- Base build: d1afd3c7. Test build: d1afd3c7 with 9b2ad8ba merged locally (234e6fbc).
- Files are mapped through source maps by `tools/perf/alloc.ts`.

| stream | d1afd3c7 | +9b2ad8ba |
|---|---|---|
| sim | 367.6 MB | **146.9 MB** (target ≤ 50) |
| engine | 679.2 | 507.4 |
| vehicles | 185.5 | 160.0 |
| total sampled | 1623.3 | 1211.0 |

Top sim allocation sites after pass 2:
- `walk` src/sim/peds.ts:1141: 23.6 MB
- `snap` src/gameplay/integration/simAdapter.ts:90 (the gameplay adapter): 23.6 MB
- `vehicleContacts` src/sim/traffic.ts:1228: 11.1 MB
- `stepVehicles` src/sim/traffic.ts:1069: 10.7 MB
- `bandAt` src/sim/peds.ts:70: 8.2 MB

Gone from the top list: `lookAhead` traffic.ts (45 MB), `step` sim/index.ts (24.4), `stepPeds` (19.9), `placeOnEdge` (10.4), `separatePeds` (10.1). `walk` went from 86.3 to 23.6 MB.

Heap, measured the same way in both runs (--heap mode):
- live after forced GC: 322.9 → 237.7 MB;
- play peaks: 556–839 → 226–365 MB.

Caveat: the base heap-mode run peaked much higher than the d1afd3c7 trace run (≤ 407.5 MB, after-GC 271.8). Read the peak delta as noisy; the allocation totals are the solid signal.

Full lists: runs/d1afd3c7-low-heap/alloc.md and runs/d1afd3c7+sim9b2ad8ba-low-heap/alloc.md.

## Pass 3 (42cbff06 on engine 1316885d)

Method: the same as pass 2, over 132 / 137 s of play. The base and test ran on different container instances; allocation totals don't depend on the machine.

| | 1316885d | +42cbff06 |
|---|---|---|
| sim stream | 167.8 MB | **116.2 MB** (target ≤ 50) |
| walk (peds.ts) | 28.1 | 19.6 |
| snap (gameplay simAdapter.ts:90) | 25.8 | 21.1 (sent to gameplay) |
| live after GC | 253.5 | 248.7 |

## Pass 4 (0cad6421, which includes ee4a8492 and db0828ce, on engine 1316885d)

Method: Low --heap, 136 s of play. Compared with pass 3, 1316885d+42cbff06.

| | pass 3 | pass 4 |
|---|---|---|
| sim stream | 116.2 MB | 137.0 MB |
| sum of the src/sim sites (top 400) | 113.1 | 133.1 |
| walk | 19.6 | 14.6 |

- The +20 MB is spread over about 30 sites at +0.5 to +2.6 MB each. Several are in code pass 4 didn't touch (writeViews, geom next, spawnPeds), which points to more sim activity plus run-to-run variance, not one regression. New in this build: clearOfObstacles (db0828ce), 1.1 MB.
- walk is 14.6 MB, not the ~6 expected.
