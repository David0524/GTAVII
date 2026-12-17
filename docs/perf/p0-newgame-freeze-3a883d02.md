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

## 684e35dd (per-frame link budget; async links with the extension): SHIP for a preview deploy
Method:
- run.ts `--notime --phases=boot,intro,dialogue,walk`, Medium and High, 1 run each.
- Two variants: "noext" is the real SwiftShader path without KHR_parallel_shader_compile; "emu" uses `--ngemu`, engine's newgame.ts shim.
- Analysis: tools/perf/p0split.ts (per-run tables in runs/p0-3a88/*-split.md).
- "Links" are getProgramParameter reads > 2 ms.

| run | card worst | cutscene worst / frames | play worst | longest single link | max links (> 2 ms) in a frame | bad-frame profile |
|---|---|---|---|---|---|---|
| 3a883d02 Medium | (whole intro) 42.5 s | 11 frames | 0.9 s | 12.7 s (veh trimmedium) | many | links |
| eb95f5dc Medium | 26.1 s | 73.0 s / 11 | 1.3 s | — | — | links |
| **684e Medium noext** | **4.2 s** | **4.2 s / 64 frames** | 1.2 s | **38 ms** | 3 | node build 1.5 s (getNodeBuilderState → TSL build) |
| 684e Medium emu | 9.8 s | 27.3 s / 11 | 2.3 s | 22.4 s (shim) | 12 | 42.4 s getProgramParameter (shim wait) |
| **684e High noext** | **8.8 s** | **3.5 s / 53 frames** | 3.6 s | **46 ms** | 3 | **node build 10.3 s** |
| 684e High emu | 11.1 s | 19.2 s / 18 | 2.1 s | 7.7 s (shim) | 12 | node build 10.8 s; 8.0 s shim wait |

Findings:
- **The no-extension path is fixed.** The cutscene animates (64 and 53 frames, against 10–11 before). No single link exceeds 46 ms. The worst frames are 4.2 s (Medium) and 8.8 s (High) on SwiftShader.
- **Engine's claim is confirmed.** What remains in the bad card frames is TSL node building: getNodeBuilderState → three.tsl build takes 10.3 s (High) and 1.5 s (Medium). It is not links.
- **"At most one link per frame" is not met as stated.** With the budget, up to 3 reads over 2 ms land in one frame (noext), but each is tiny (≤ 46 ms). With the extension path, 12 are issued per frame by design.
- **The emu runs are inconclusive by construction.** The shim reports COMPLETION true after 3 frames, but SwiftShader has not linked yet, so the next LINK_STATUS read waits for all 12 queued links in the GPU process (single reads of 7.7–22.4 s). A real driver compiles those on its own threads. So the cutscene stall in emu is a shim artifact, and the extension path's behaviour has to come from hardware.
- Material attribution of async links is "?": links are issued from the asyncLinks queue outside renderObject, so the probe has no drawing object at linkProgram time.
