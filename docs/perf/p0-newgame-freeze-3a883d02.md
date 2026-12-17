# P0: New Game freeze on the period card (3a883d02, 9.3.2)

Method: run.ts `--notime --phases=boot,intro,dialogue`. No ?time, so New Game uses the game's own start clock.
Medium and High, seed 1974, SwiftShader. The real path is menu → New Game → period card → cutscene (capped at 60 s, then seeked) → play.

| | Medium | High |
|---|---|---|
| intro worst frame | **42.5 s** (at +143 s), then 21.4 s, 17.2 s | **58.7 s** (at +204 s), then 27.6 s, 25.4 s |
| frames > 3× median | 38 | 38 |
| program links (> 2 ms) | 184, 85.7 s total | 208, 120.9 s total |
| warm-arrival | starts at 78 s; 216 classes in 54 slices; done at 222 s | starts at 101 s; 216 classes in 46 slices; done at 296 s |

Top link materials:
- Medium (s): veh-vinyl-met trimmedium 12.7, veh-paint-flat trimmedium 12.1, veh-shut-met 7.2, veh-shut-flat 6.8, veh-anon-map-tr-po 5.8, veh-wheeltrim 5.6.
- High (s): veh-vinyl-met trimhigh 16.4, veh-paint-flat trimhigh 15.7, MeshStandardNodeMaterial 14.9, veh-shut ×2 17.3, veh-wheeltrim 7.4.

Earlier ?time=12:30 runs showed the same mechanism on 3a883d02 / a5b2c0c8 / bc956dff, with single frames of 80–104 s.

Cause: warm-arrival compiles its slices synchronously. Each slice's draws call getProgramParameter(LINK_STATUS) inside the frame (three _completeCompile ← createRenderPipeline ← renderObject), so a slice with heavy vehicle variants blocks the main thread for the whole link time. On real hardware the links are faster, but the same pattern produces multi-second stalls, and the stalls starve audio scheduling.

Fix targets:
- engine: use parallel compile (KHR_parallel_shader_compile, polling COMPLETION_STATUS before first draw) and cap links per frame.
- vehicles (optional): the ?vehphys arms cut link cost about 2× (std / fake) to about 6× (0).
- Target: no intro frame > 3× median on Medium/High in this run.

## Re-test on engine eb95f5dc (12 s card cap): HOLD. The links moved into the cutscene.
Same method, plus run.ts now notes the cutscene's first frame (card = intro start → cutscene; cutscene → play).

| | 3a883d02 Medium | eb95f5dc Medium | 3a883d02 High | eb95f5dc High |
|---|---|---|---|---|
| card: worst frame / links | — (not split) | 26.1 s / 15.8 s | — | 37.8 s / 37.6 s |
| cutscene: worst frame / hitches / links | 42.5 s / 11 / 85.7 s (whole intro) | **73.0 s** / 2 / **79.6 s** (11 frames in total) | 58.7 s / 12 / 120.9 s | **91.7 s** / 3 / **98.1 s** (10 frames) |
| play + walk: worst / links | 0.9 s / 0 | 1.3 s / 0 | 1.2 s / 0 | 2.0 s / 0.1 s |
| total intro links | 85.7 s | 95.4 s | 120.9 s | 135.7 s |

Load marks:
- `castReady:warm-capped at 12 s (arrival 0/284 classes)` (Medium) and `(arrival 0/333)` (High). The cap releases the card before any arrival class is warm.
- Arrival then compiles inside the cutscene, with a "warmup"/"vehicle-warmup" root and vehicle trimmedium/trimhigh materials, then `held at slice 8: waiting for the veil`.
- The 12 s cap is wall-clock, but a single sync slice frame lasts 26–92 s, so the cap cannot bound a frame.
