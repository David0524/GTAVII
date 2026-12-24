# Review series for engine, on 9.4 (2dc7a0e1)

`git am docs/patches/fifteen-x/*.patch`. Each patch type-checks after the ones before it; together they equal claude/fifteen-x-74 in src and tests. Order matters only for 3 after 2.

| patch | on by default? | what to look at |
|---|---|---|
| 0001 shop plugs | **yes** | two lines in World.ts; `applyPlug` sets `needsUpdate` |
| 0002 shared clock and sun uniforms | **yes** | changes shader source, so shader keys change |
| 0003 replay (`?recorded=1`), lean refresh (`?lean=1`) | **no** | replaces some of three's functions at run time; read docs/perf/RECORDED_DRAWS.md first |
| 0004 game logic | **yes** | seven small savings, each tested against the old code; prompts on screen still need a look in a real browser |

## Evidence (replay on against off)
| check | result |
|---|---|
| full test suite | 445 pass, 0 fail, 2 known open items (neck seam, boards 99 and 105) |
| 30 minutes roaming, High, WebGPU | 151,380 rechecks correct, 0 GPU errors, 0 broken shaders (466bb4cea) |
| pictures, High, WebGPU, night in rain | no difference beyond the scene's own drift (466bb4cea) |
| pictures, two shops, in and out | same (12981e4e3, before the Ultra fix) |
| pictures, High, WebGL2, noon | same on 60a73e657; **repeat on 466bb4cea still running** |
| pictures, Ultra, WebGPU | 0 GPU errors on 466bb4cea; **pictures not judged yet, running** |
| time, High, WebGPU | loop -24% in 8 interleaved pairs, **provisional**: the test page's counters favour the replay |

Not covered: driving, gunfire, WebGL2 and Medium timing, a real graphics card, plain pictures of patch 2 against 9.4 without it.
