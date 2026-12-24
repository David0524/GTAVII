# Review series for engine, on 9.4 (2dc7a0e1)

**Version 2, 12-24. Don't use version 1 (1ab8027df):** its replay could set up shadows for the wrong camera on Ultra. The code here equals 84097329b.

**Keep the replay off on Ultra for now:** one single frame in one view differed in its soft contact shading; cause not known yet.

`git am docs/patches/fifteen-x/*.patch`. Each patch type-checks after the ones before it; together they equal claude/fifteen-x-74 in src and tests. Order matters only for 3 after 2.

| patch | on by default? | what to look at |
|---|---|---|
| 0001 shop plugs | **yes** | two lines in World.ts; `applyPlug` sets `needsUpdate` |
| 0002 shared clock and sun uniforms | **yes** | changes shader source, so shader keys change |
| 0003 replay (`?recorded=1`), lean refresh (`?lean=1`) | **no** | replaces some of three's functions at run time; read docs/perf/RECORDED_DRAWS.md first |
| 0004 game logic | **yes** | seven small savings, each tested against the old code; prompts on screen still need a look in a real browser |

## Evidence for the replay (on against off), all on 84097329b
| check | result |
|---|---|
| pictures, High, WebGPU, 22:00 in rain, four views | no difference beyond the scene's own drift, 0 GPU errors |
| pictures, High, WebGL2, 14:00, four views | same |
| pictures, High, WebGPU, two shops, in and out | same, 0 GPU errors |
| pictures, Ultra, WebGPU, four views | three pass, one single-frame difference open; 0 GPU errors |
| time, High, WebGPU, 14:00, no counters | loop 28.6 -> 22.2 ms (-22%, 6 pairs) and 26.8 -> 19.3 ms (-28%, 8 pairs), every pair lower |
| 30 minutes roaming, High, WebGPU | pass: 152,636 rechecks, none wrong; 0 GPU errors; never switched itself off |
| full test suite | one failure, read as a false alarm: "cost: camera update" took 0.21 ms against a limit of 0.15 while the machine was overloaded. Repeated alone: 3 of 3 pass with the patches and 3 of 3 without. They don't touch the camera. The rest passed, except the 2 known open items |

Between the pictures, hundreds of objects are hidden, moved, given new materials or switched in and out of the shadows.

Not covered: driving, gunfire, timing on WebGL2, Medium and Ultra, a real graphics card, and before-and-after pictures of patch 2 (noon, night, rain, both graphics systems), which engine asked for.
