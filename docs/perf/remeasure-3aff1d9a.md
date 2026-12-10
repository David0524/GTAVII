# Re-measure: engine 3aff1d9a against the baseline 6dc224ab

Perf stream, 2026-12-10. Same harness, same seed and the same fixed route (`tools/perf/run.ts`). The build is unminified with source maps, on WebGL2/SwiftShader. Compare tool: `tools/perf/compare.ts`.

## What 3aff1d9a brings, relative to 6dc224ab

| change | owner | commit |
|---|---|---|
| request 5: warm-up framework, sliced trimesh builds, no per-frame layout read | engine | 15b0877c, 1d1c34ac |
| `aimTargets` / `contextAction` / ray fix | gameplay | 86d00fb9, via ac7a590b |
| minimap tile cache | UI | b38e9f0c |
| interiors Ultra P0 (shared material, lightmap arrays) | interiors | 08e25639 |
| High pool 650 | sim | 222bf354 |

Characters' warm-up and slicing commits (7be6d87a, f072a92d, c0293bb4, bb5df8b1) are **not** in this build. Neither is any vehicles fix.

## Low (iPhone proxy)

### 6dc224ab → 3aff1d9a · low · webgl2

| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB |
|---|---|---|---|---|---|---|---|---|---|
| boot | 2757 → 2334.6 ✓ | 12.8 → 29.1 ✗ | 2757 → 2050.9 ✓ | 3 → 3 | 10 → 12 ✗ | 43 → 39 ✓ | 4050.2 → 2262.6 ✓ | 53 → 22.9 ✓ | 288.6 → 421.3 ✗ |
| intro | 1272.6 → 2823 ✗ | 126 → 241.3 ✗ | 32 → 42.8 ✗ | 20 → 19 ✓ | 13 → 18 ✗ | 3 → 8 ✗ | 64.7 → 3174.2 ✗ | 18.3 → 54.7 ✗ | 477.8 → 578.8 ✗ |
| dialogue | 135.2 → 108.1 ✓ | 5.2 → 5.8 ✗ | 49.8 → 29.3 ✓ | 1 → 2 ✗ | 5 → 4 ✓ | 0 → 0 | 0 → 0 | 13.5 → 5.5 ✓ | 332.9 → 532.2 ✗ |
| walk | 90.4 → 47.6 ✓ | 3.2 → 2.7 ✓ | 47.5 → 26.6 ✓ | 1 → 0 ✓ | 5 → 3 ✓ | 0 → 1 ✗ | 0 → 2.2 ✗ | 4.9 → 61.9 ✗ | 353.9 → 537.1 ✗ |
| diner | 1455.7 → 1491.2 ✗ | 59.2 → 57.6 ✓ | 45.8 → 56.2 ✗ | 1 → 1 | 8 → 6 ✓ | 8 → 9 ✗ | 1242.3 → 1245.7 ✗ | 11.1 → 12 ✗ | 371.3 → 405.6 ✗ |
| corwin | 264.2 → 158.9 ✓ | 10.3 → 6.5 ✓ | 95.9 → 81 ✓ | 4 → 5 ✗ | 10 → 7 ✓ | 7 → 8 ✗ | 33.2 → 51.2 ✗ | 27.3 → 12.6 ✓ | 412.4 → 569.5 ✗ |
| car-enter | 5699.4 → 5660 ✓ | 135.4 → 155.9 ✗ | 186.4 → 200.1 ✗ | 2 → 2 | 7 → 7 | 30 → 37 ✗ | 5254.4 → 5129.6 ✓ | 29.5 → 28.7 ✓ | 480.5 → 471.4 ✓ |
| drive | 340.7 → 2412.1 ✗ | 17.1 → 74.9 ✗ | 39 → 60.5 ✗ | 2 → 2 | 5 → 10 ✗ | 5 → 36 ✗ | 142.4 → 3754.6 ✗ | 14.9 → 21.5 ✗ | 621.6 → 557.9 ✓ |
| crowd | 283.4 → 69.1 ✓ | 8.7 → 2.4 ✓ | 100.9 → 51 ✓ | 4 → 0 ✓ | 14 → 5 ✓ | 6 → 13 ✗ | 66.2 → 54.6 ✓ | 28.5 → 12.4 ✓ | 662.1 → 645.4 ✓ |

## High (desktop proxy)

### 6dc224ab → 3aff1d9a · high · webgl2

| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB |
|---|---|---|---|---|---|---|---|---|---|
| boot | 4189.2 → 2796.3 ✓ | 6.1 → 43.4 ✗ | 4189.2 → 2780.4 ✓ | 2 → 4 ✗ | 11 → 14 ✗ | 63 → 66 ✗ | 6994.4 → 5998.3 ✓ | 40.3 → 49.3 ✗ | 544.9 → 732.2 ✗ |
| intro | 8982.9 → 9354.3 ✗ | 304.5 → 445.4 ✗ | 174.5 → 123.3 ✓ | 12 → 11 ✓ | 38 → 27 ✓ | 49 → 50 ✗ | 13911.8 → 10715.4 ✓ | 39 → 30.8 ✓ | 1054.7 → 980.4 ✓ |
| dialogue | 178.6 → 189.3 ✗ | 3.5 → 4.1 ✗ | 113.7 → 149.4 ✗ | 1 → 2 ✗ | 14 → 10 ✓ | 0 → 2 ✗ | 0 → 37.2 ✗ | 3.7 → 9.6 ✗ | 907.1 → 987 ✗ |
| walk | 93.7 → 62.2 ✓ | 2.1 → 1.4 ✓ | 72.2 → 61.6 ✓ | 0 → 0 | 11 → 12 ✗ | 0 → 1 ✗ | 0 → 2.9 ✗ | 3.2 → 7.3 ✗ | 912.3 → 1001.2 ✗ |
| diner | 1965.2 → 1772.1 ✓ | 44.2 → 45.8 ✗ | 103.6 → 117.3 ✗ | 1 → 2 ✗ | 30 → 11 ✓ | 7 → 9 ✗ | 1580.3 → 1206.2 ✓ | 17.8 → 66.3 ✗ | 1028.8 → 1004.4 ✓ |
| corwin | 952.9 → 671.5 ✓ | 15.5 → 16.6 ✗ | 552.2 → 170.6 ✓ | 3 → 3 | 19 → 11 ✓ | 11 → 6 ✓ | 654.8 → 33.9 ✓ | 46.5 → 32.4 ✓ | 1072.2 → 1094.2 ✗ |
| car-enter | 66942.1 → 69090.4 ✗ | 284.4 → 759.2 ✗ | 66942.1 → 69090.4 ✗ | 1 → 2 ✗ | 8 → 10 ✗ | 89 → 90 ✗ | 64585.3 → 67117.1 ✗ | 22.9 → 30.9 ✗ | 1059 → 1088.8 ✗ |
| drive | 11609.6 → 52297.9 ✗ | 223.3 → 788.8 ✗ | 3413.9 → 50285.5 ✗ | 2 → 2 | 17 → 20 ✗ | 25 → 92 ✗ | 10870.6 → 97848.8 ✗ | 31.4 → 32.5 ✗ | 1266.7 → 1095 ✓ |
| crowd | 71.9 → 180.3 ✗ | 1.6 → 4 ✗ | 59.8 → 131.8 ✗ | 0 → 1 ✗ | 9 → 11 ✗ | 0 → 4 ✗ | 0 → 78.1 ✗ | 2.8 → 23.9 ✗ | 1079.9 → 1125.1 ✗ |

**Caveat:** car-enter and drive switched models between the runs. Low: sedan in the baseline, homestead wagon now. High: ferris in the baseline, bancroft now. The harness picks the nearest stopped car and prefers sedans, so the number of materials compiled differs by model. Read those rows as "still compiling", not as a precise delta.

## Verdicts per change

- **Gameplay 86d00fb9: target met.**
  - `aimTargets` / `touchMode` went from 18–27% to **0.0%** of main-thread JS on foot (Low: dialogue, walk, diner, corwin, crowd). `contextAction` is at most 2.5%.
  - The gameplay loop section fell 6.1 → 2.2 (Low walk) and 5.3 → 1.8 (Low dialogue). SwiftShader ms, so relative only.
  - Low crowd: worst 283 → 69 ms, hitches 4 → 0, long tasks 14 → 5.
  - Allocation: `BoxWorld.slabs` went from 2.57 GB to under the top 25. Total sampled allocation during play fell 5.6 GB → 2.8 GB.
- **Engine request 5:**
  - **Warm-up works for the world classes.**
    - High intro: shader-link time during the cutscene fell 7.35 s → 1.62 s; after the cutscene (play start) 5.71 s → 2.73 s.
    - About 5.5 s of links moved into the arrival warm frame: one 9.4 s SwiftShader frame, behind the veil.
    - Still linking in play: characters' Teddy SSS shadow (2.67 s at play start) and the beat_cop combatant (1.8 s at 34 s), which wait on characters' unmerged warm-up; the crowd's instanced materials (Low intro: 2 × 2.68 s); gameplay `gunplay-fx/fx-decals` (451 ms, Low intro); every vehicle; the interior material (diner 1.21–1.25 s, unchanged).
  - **checkSize: fixed.** `checkSize` is gone from every long task, and the input+ui loop section fell out of the top 4.
  - **Trimesh slicing: partly.** The `Physics.ts:138` pump still appears inside long tasks right after teleports: 109–116 ms in car-enter and 48–64 ms in corwin, at both tiers. That's the "24 ms while the spawn waits" path. In normal play (walk, drive, crowd) it's at most 8 ms. `Physics.build` at 110 ms in the Low crowd is gone. New churn: `Physics.ts:138` allocates 190 MB over the route.
- **UI b38e9f0c: fixed.** MiniMap `tile` / `draw` no longer appears in any long task. It was 61 ms in the drive.
- **Interiors 08e25639: memory regression on Low.**
  - `src/interiors/runtime/lightmaps.ts:13` allocates the lightmap arrays at module load on **every tier**: `lmLamp` 32 MB + `lmWin` 8 MB, CPU copies kept.
  - Low snapshot after GC went from 411–498 MB to 559 MB. JS heap peak in play rose from 333–354 MB to 532–570 MB in dialogue, walk and corwin.
  - The Low crowd peak stayed at 645 MB: gameplay's churn cut offset the rise.
- **Sim 222bf354 (High pool 650): costs CPU in crowded phases.**
  - `stepPeds` share of main-thread JS on High walk went 4.4% → 10.0%; the sim loop section is now the second biggest after render, on High walk and dialogue.
  - High crowd: loop CPU p95 59.8 → 131.8 ms, worst× 1.6 → 4.0 (the gate fails it), and the render-submit section 26.4 → 36.8 ms with the bigger crowd.
  - High heap in the crowd phase: +45 MB.

## Gate at 3aff1d9a

- **Low: passes.**
- **High: fails.**
  - car-enter worst× 759 and drive worst× 789 (vehicles' shader compiles; not fixed).
  - crowd worst× 4.0, allowed 3 (sim's pool of 650).
  - Allowances are not raised.

**Ratchet (lowered after this run):** Low crowd long tasks 18 → 8, hitches 6 → 2, worst× 12 → 4; Low walk long tasks 7 → 5, worst× 5 → 4.
