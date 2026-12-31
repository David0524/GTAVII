# The ten largest costs on High's main thread, with a cure each (KIT 9d09e5531, 12-31)

`npx tsx tools/perf/cpudiff.ts --sides=<dist with --sourcemap> --spots='-29,-42,-98;-621,-1708,0;-334,-640,0' --rounds=3 --night=0`: WebGL2, High, 13:00, three fresh starts, rooms up, draws dropped, 15 s of
CPU profile at each place, fronts complete. The first place is measured 1.5 to 2 minutes after the start, the others after it. Software machine: shares and order carry over, milliseconds do not.
ms a frame, middle of three starts; the rows do not overlap except where said. The cures are proposals from reading the code; none was tried.

| | what | Madison Sq., after the start | Times Square | Sixth (-334,-640) | where | owner | cure |
|---|---|---|---|---|---|---|---|
| | whole frame | 95.9 | 41.9 | 37.9 | | | |
| 1 | **crowd: the walk table sent whole each time a figure is ready** | 19 (in "shadow: crowd") | 0.8 | 0.2 | `CrowdRenderer.writeAtlas`: `atlas.needsUpdate = true` | crowd | send only the rows written, in bands (the pattern is in `src/render/bandUpload.ts`, there for compressed textures) |
| 2 | **crowd: a near person built in one go** | 0 | **15.2** | 1.3 | `CrowdRenderer.embody` -> `new Character` -> `build()` runs `buildSteps` to its end inside `onWorker` | crowd, with characters | the steps are a generator already; use `deferBuild` + `buildAsync` as `spawnAsync` does, a few ms a frame |
| 3 | crowd: filling the walk table | 13.1 | 0 | 0 | `finishTemplate` -> `writeAtlas` -> `boneTexels` (some ten small arrays a bone; much of the 4.6 ms of garbage collection there) | crowd | do it in the build worker and hand over the half floats |
| 4 | drawing cars, moving | 8.2 | 2.7 | 3.7 | 35 to 51 draws; `promote`/`createStaticCar` come on top (0.5 to 2.5) | vehicles | fewer draws a near car; share materials so that no uniform group is new |
| 5 | drawing the modelled fronts | 5.8 | none there | 4.1 | `exteriors_merged`, 33 draws at 0.12 to 0.17 ms each | exteriors 1, engine | one material for several stones with the kind in a vertex attribute |
| 6 | full-screen passes | 5.3 | 3.6 | 4.5 | 14 or 15 passes, 0.3 ms each, four times an ordinary draw | engine | keep their render objects and bindings from frame to frame; ask why they are refreshed |
| 7 | the city's chunks | 3.7 | 1.7 | 4.3 | `world/chunk#`, 36 to 145 draws at 0.03 to 0.05 ms | engine | join chunks of one material |
| 8 | parks and trees | 5.3 | 2.4 | 2.5 | 12 to 22 draws at 0.2 ms each, the dearest draws in the city | vegetation | find what is updated for each of them every frame |
| 9 | the simulation's step | 5.2 | 3.4 | 3.2 | `sim/index.ts:391`: `stepPeds` 1.7, `stepVehicles` 0.9, `cellsNearQ` 0.65 | sim | people beyond 60 m every second step |
| 10 | crowd: placing the figures | 3.0 | 4.2 | 1.3 | `CrowdRenderer.setAgents` | crowd | figures beyond the middle distance every second frame |

Just outside: `updateMatrixWorld` 2.2 everywhere (engine: things that never move need no new matrix), garbage collection 0.4 to 4.6, shadows apart from row 1 about 3 to 5 (contained in no row).

**Drawing as such is the largest block**: 22 to 27 ms of 38 to 42 for 340 to 480 draws once the start is over, 0.06 ms a draw. Inside it three spends about 8 ms on uniform groups (`Bindings.updateForRender`, of that
`updateByType` 3.4) and 5 ms on node updates (`Nodes.updateForRender`). That is the new renderer's subject; until then every draw less saves about 0.06 ms here.

**First two: rows 1 and 2.** Row 1 goes over in the first minutes, but falls exactly when the player starts to play. Row 2 comes with every walk through a crowd, and one build in one piece is a long frame.

## Rows 1 to 3 cured: crowd's 0507e7ad1 (12-31)

Old and new ways in the same build (`?nearwhole=1&wholeatlas=1` against none), WebGL2, High, 13:00, three fresh starts a side, rooms up, order old new new old old new. ms a frame, middle of three starts, all three in brackets.

| | old way | new way |
|---|---|---|
| **Madison Square, 1.5 to 2 min after the start: typical frame callback** | 69.5 (67.3, 74.1, 69.5) | **48.2** (45.8, 48.2, 57.8) |
| sending textures (`texSubImage2D`) | 19.1 | 1.3 |
| finishing figures (`finishTemplate`; packing is in the worker on both sides) | 3.0 | 2.4 |
| **Times Square: building near bodies** (`buildSteps`) | 8.8, in the worker's message | 11.8, inside the frame |
| longest single task there | 324, 323, 178 | 233, 259, 210 |
| typical frame callback there | 28.0 | 45.4 (the building now counts inside it) |

- **The walk table: done.** 19 ms down to 1.3; together with finishing the figures 3.7, target 4 met. The whole frame there is about 30% shorter.
- **Near bodies: spread, not cheaper, and that is what the change is for.** The same work is done in slices. My target of 3 ms a frame cannot be checked here: on a slow machine the slice is a fifteenth of the frame, and this
  machine is slow. The longest tasks are shorter in two of three starts, but most of what is left in them is not the crowd's. A verdict on smoothness needs a graphics card.
