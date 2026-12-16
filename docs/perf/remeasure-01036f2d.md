# Engine 01036f2d, Low (vs 9.3.1 d1afd3c7)

Method: Low, seed 1974, fixed route, SwiftShader. Two runs:
- a trace run, used for frames, links and node-material setups in play;
- a `--heap --no-trace` run, using the CDP sampling profiler with collected objects included, from the first play phase onwards.

01036f2d contains d1afd3c7 plus Rapier step without map resync (01036f2d), compactPieces scratch (50226585), material CPU texture drop (4d4fe8d4), sim b7309614, 9.4 hero/board hooks and more.

## Memory (the ask)
| | d1afd3c7 | 01036f2d |
|---|---|---|
| engine stream allocation in play | 679.2 MB | **293.6 MB** |
| compactPieces (Physics.ts:29) | 227.0 MB | < 16 (off the top list) |
| Physics.update (Physics.ts:92) | 156.8 MB | < 16 (off the top list) |
| PostFX.render | 199.6 MB | 190.8 MB (now the #1 site) |
| live after GC (trace run) | 271.8 MB | 251.7 MB |
| play heap peaks (trace run) | 251–407.5 MB | 249–381.7 MB |
| play heap peaks (heap run) | 556–839 MB (noisy) | 235–397 MB |

Low play peaks are under 400 MB in every play phase in both runs.

## Frames and gate
- `npm run perf` gate (Low): only **car-enter hitches 4 (allow 3)** fails. walk worst× is 3.8 (was 5.2). crowd p95 is 26 ms (was 45.3).
- The car-enter hitches line up with 69 NodeMaterial.setup calls in play. About 50 of them are the player car's materials in car-enter, on `Scene/vehicle:scoop/LOD/...`: paint, chrome, under, shut, trim, headlamp, taillamp, gauge, decals. The program links are 0, so this is node build and setup, not compiling. Owner: vehicles.

## Regression: the Low card is 3× longer
- New game → ui:cutscene: **66 s → 178 s**.
- warm-arrival: 204 classes in 24 slices → **243 classes in 207 slices**. The slices are back to about 1 class each on Low.
- Intro draw p50 is 235 → 7025: the warm passes now draw behind the card for longer.
- Likely in the 9.4 hooks merged since d1afd3c7 (hero/precompile hooks, parked promotions). That isn't bisected.
