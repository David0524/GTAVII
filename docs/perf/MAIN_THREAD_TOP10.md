# The ten largest items on High's main thread

Integration 67b6d672a with the fronts' shadow patch, 12-31. WebGPU, 480x270, graphics work dropped, four standing places by day and night, 150 frames each, CPU profile. The profiler makes everything dearer: about 29 ms a frame here against 21 to 24 without it. **Use the shares.** Two profiles of the same places differ by up to 1.5 ms for the largest items.

| # | item | ms | share | owner | the number to bring down |
|---|---|---|---|---|---|
| 1 | **Finding out, per object, which values changed** (three.js: clocks, colors, matrices of every draw, most the same as the frame before) | 5.5 to 6 | 20% | 15X now, own engine later | about 490 draws a frame, each checked anew. Replay and "refresh only what changed" are built: -8% by day on an older build; off until its pictures are done on this one |
| 2 | **Checking what each object is drawn with** (program, textures, material changed?) | 4 to 5 | 15% | 15X now, own engine later | the same draws; the replay skips this too |
| 3 | Going through the objects of each pass | 3.5 to 4 | 13% | everybody who draws | **draws:** people 57 to 76, cars 84 to 101, plain houses 150, trees 35, lamps and street furniture 34 to 38, fronts 47 to 66 (their shadows are done) |
| 4 | The draw calls themselves | 2.3 | 8% | the same | the same |
| 5 | Matrices of the whole scene | 1.5 | 5% | engine | things that never move should not be asked each frame |
| 6 | Scene walk, once for the picture and once for each shadow map | 1.6 | 5% | engine; each owner's object count | objects in the scene, also unseen ones |
| 7 | Simulation | 1.3 to 1.5 | 5% | sim | step 1.4 ms, of it walkers 0.6 |
| 8 | Bindings and uploads | 2.2 | 8% | 15X, then each owner | KB sent a frame |
| 9 | Crowd's per-frame lists (`setAgents`) | 0.9 to 1.0 | 3% | crowd | 0.95 -> 0.5 |
| 10 | Traffic's instance lists (`setInstances`) | 0.7 to 0.9 | 3% | vehicles | 0.8 -> 0.4 |
| | Beginning and ending passes | 0.8 | 3% | engine | number of passes |
| | Fronts' loader | 0.7 -> about 0.2 | | 15X, done in the patch | |

**What it says**
- **Three quarters of the time is three.js working out again what it did the frame before,** draw by draw. No single game function is above 1.5 ms. So the owners' best lever is the number of draws and objects, not faster code.
- **At about 0.03 ms a draw here (E: items 1 to 4 and 8 over some 490 draws),** ten draws less are worth about 1.5% of the main thread.
- **The replay goes after items 1, 2 and part of 3, 4 at once,** and is finished but for its pictures on this build. It is the largest thing that can go in before the own engine's list.

**A trap for the next reader:** the profile gives 1.5 ms to our own `shaderOutputs.ts`. Counted, it runs 12 times in 150 frames: the time belongs to three's code around it.

Tools: `tools/perf/standStill.js` (what runs), `tools/perf/topFunctions.cjs` (the table).
