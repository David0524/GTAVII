# Re-measure: engine 5067736e (interiors round 2)

Perf stream, 2026-12-10. Same harness, seed and fixed route, WebGL2/SwiftShader. New since d1510c26 (Low) and 3b5f0aa0 (High):

- interiors `7a11eedc`: one sun program, warm-up for every interior program, deferred Ultra lightmap, memory;
- interiors `dcf6edee`: lightProps hook;
- interiors Grand Central hero;
- engine wiring `5067736e`.

## Low: d1510c26 → 5067736e

### d1510c26 → 5067736e · low · webgl2

| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB | draw calls p50 |
|---|---|---|---|---|---|---|---|---|---|---|
| boot | 3083.9 → 2293.2 ✓ | 38.8 → 50.5 ✗ | 3083.9 → 2241.5 ✓ | 3 → 5 ✗ | 23 → 11 ✓ | 38 → 38 | 2636.7 → 2408.3 ✓ | 400.8 → 22.3 ✓ | 455.5 → 403.4 ✓ | – → – ✗ |
| intro | 1632.1 → 2697.4 ✗ | 136 → 207.5 ✗ | 43.7 → 60.4 ✗ | 25 → 30 ✗ | 24 → 30 ✗ | 8 → 12 ✗ | 1377.3 → 2686.2 ✗ | 36.8 → 26.9 ✓ | 684.3 → 624.7 ✓ | – → – ✗ |
| dialogue | 123.5 → 130.9 ✗ | 5.9 → 6.3 ✗ | 33.3 → 31.6 ✓ | 1 → 2 ✗ | 2 → 4 ✗ | 0 → 0 | 0 → 0 | 11.4 → 14 ✗ | 383 → 334.5 ✓ | – → – ✗ |
| walk | 49.3 → 50.9 ✗ | 2.5 → 2.2 ✓ | 30.5 → 38.4 ✗ | 0 → 0 | 2 → 2 | 1 → 1 | 2.9 → 3.7 ✗ | 2 → 5.3 ✗ | 395.3 → 343.2 ✓ | – → – ✗ |
| diner | 1781.6 → 98.4 ✓ | 58.2 → 3.9 ✓ | 78.4 → 47.7 ✓ | 3 → 1 ✓ | 12 → 7 ✓ | 9 → 0 ✓ | 1627.1 → 0 ✓ | 21.5 → 13.9 ✓ | 484.4 → 457.7 ✓ | – → – ✗ |
| corwin | 307.4 → 223.6 ✓ | 9.7 → 7.7 ✓ | 95.4 → 70.5 ✓ | 3 → 2 ✓ | 12 → 9 ✓ | 7 → 0 ✓ | 53.2 → 0 ✓ | 11.9 → 24.7 ✗ | 785.9 → 773.5 ✓ | – → – ✗ |
| car-enter | 8789.8 → 6531 ✓ | 173.7 → 123.9 ✓ | 176 → 234.5 ✗ | 2 → 2 | 10 → 7 ✓ | 35 → 36 ✗ | 8157.8 → 5913.4 ✓ | 31.8 → 19.7 ✓ | 834.6 → 851.5 ✗ | – → – ✗ |
| drive | 3033.1 → 2411.1 ✓ | 86.7 → 88.6 ✗ | 65.1 → 52.6 ✓ | 2 → 1 ✓ | 13 → 6 ✓ | 32 → 13 ✓ | 5112.2 → 2033.7 ✓ | 24.9 → 16.4 ✓ | 630.7 → 967.3 ✗ | – → – ✗ |
| crowd | 66.4 → 51.8 ✓ | 2.6 → 1.9 ✓ | 43.2 → 38 ✓ | 0 → 0 | 4 → 2 ✓ | 0 → 0 | 0 → 0 | 29.2 → 4.6 ✓ | 633.9 → 1026.2 ✗ | – → – ✗ |

## High: 3b5f0aa0 → 5067736e

### 3b5f0aa0 → 5067736e · high · webgl2

| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB | draw calls p50 |
|---|---|---|---|---|---|---|---|---|---|---|
| boot | 2768.5 → 5937.5 ✗ | 57 → 89.2 ✗ | 1273.4 → 2880.5 ✗ | 5 → 6 ✗ | 18 → 23 ✗ | 65 → 74 ✗ | 6230 → 10486.4 ✗ | 40.9 → 42.4 ✗ | 692.1 → 679.9 ✓ | – → – ✗ |
| intro | 8514.3 → 13099.8 ✗ | 332.6 → 210.3 ✓ | 181.4 → 1236.9 ✗ | 9 → 9 | 29 → 52 ✗ | 53 → 53 | 9923.9 → 17257 ✗ | 23.1 → 52.5 ✗ | 1116.5 → 844 ✓ | – → – ✗ |
| dialogue | 82 → 137.3 ✗ | 1.9 → 2.1 ✗ | 63.5 → 117.7 ✗ | 0 → 0 | 10 → 21 ✗ | 0 → 0 | 0 → 0 | 7 → 4.1 ✓ | 948 → 896 ✓ | – → – ✗ |
| walk | 73.5 → 98.2 ✗ | 1.9 → 1.8 ✓ | 62.6 → 82.4 ✗ | 0 → 0 | 9 → 17 ✗ | 1 → 1 | 2.6 → 2.6 | 2.7 → 5.6 ✗ | 965.1 → 897.7 ✓ | – → – ✗ |
| diner | 1815.1 → 585.1 ✓ | 46.1 → 10.4 ✓ | 177 → 195.8 ✗ | 4 → 2 ✓ | 12 → 20 ✗ | 9 → 2 ✓ | 1297.1 → 47.6 ✓ | 25.6 → 36.7 ✗ | 1055.9 → 956.9 ✓ | – → – ✗ |
| corwin | 560.9 → 360 ✓ | 11.9 → 5.6 ✓ | 427 → 252.4 ✓ | 3 → 3 | 17 → 24 ✗ | 8 → 0 ✓ | 289.5 → 0 ✓ | 22.3 → 8 ✓ | 1239.1 → 1093.4 ✓ | – → – ✗ |
| car-enter | 65874.5 → 67118.2 ✗ | 379.7 → 913.2 ✗ | 65874.5 → 67118.2 ✗ | 1 → 2 ✗ | 8 → 11 ✗ | 87 → 88 ✗ | 63500.4 → 64416.7 ✗ | 29.7 → 52 ✗ | 1305 → 1097.4 ✓ | – → – ✗ |
| drive | 48863.9 → 45835.5 ✓ | 867.9 → 658.6 ✓ | 29797.7 → 270.8 ✓ | 3 → 3 | 17 → 27 ✗ | 86 → 51 ✓ | 73439.8 → 43296.2 ✓ | 38.2 → 52.5 ✗ | 1161.5 → 1021.5 ✓ | – → – ✗ |
| crowd | 137.5 → 82.2 ✓ | 3.1 → 1.8 ✓ | 117.2 → 76.4 ✓ | 1 → 0 ✓ | 12 → 15 ✗ | 1 → 0 ✓ | 5.8 → 0 ✓ | 3.9 → 19.3 ✗ | 1192.9 → 1047.8 ✓ | – → – ✗ |

## Verdicts

- **Interiors: first-draw stall fixed.**
  - Diner: 0 shader links at Low (it was 9, 1.63 s). Worst frame 1782 → 98 ms; worst× 58 → 3.9; hitches 3 → 1.
  - High diner: interior links 1297 ms → 0. The remaining 48 ms is a crowd ped.
  - Corwin: 0 links at both tiers.
  - The interior programs now compile in the arrival warm frame: `interiors_warmup` 2.43 s at Low, inside the veil window (intro 0–15 s).
- **Interiors: Low memory fixed.** `lmLamp` / `lmWin` (40 MB) no longer appear on Low. Interiors-attributed retained is 6.7 MB; churn 108 → 94 MB.
- **Engine:** gunplay-fx `fx-decals` link 1279 → 126 ms (Low). The 400 ms boot GC is gone (22 ms).
- **Still open:**
  - **Vehicles:** car-enter and drive, unchanged. High: 88 + 51 links.
  - **Characters, High intro:** `crowd/Mesh` 2.65 + 3.66 s at 57–60 s into the cutscene (not in the 3b5f0aa0 run), and beat_cop 0.99 + 0.73 s.
  - **Engine, High intro:** chunk lod1 2.18 s and the unnamed `Scene/Mesh [MeshBasicNodeMaterial]` 1.18 s.
- **Unattributed, High:** render submit in steady phases rose (dialogue 21.7 → 45.4 ms mean, walk 19.5 → 26.4) with **the same draw count** (570 vs 572, partial A/B) and no shader links. That points at GPU-side cost: new interior prop lighting, or the irradiance-volume hook, blocking through SwiftShader. It can't be attributed in the container. Needs a `?bench=1` run on real hardware (BUDGETS.md lists the fields).
- **Memory (Low):** live after GC is 535 MB (d1510c26: 570). The play peak is 1026 MB in the crowd phase: the heap climbs 340 → 1026 MB from corwin to crowd as uncollected churn. Holders after GC: world/chunk# 84 MB (engine), hairNear 49 MB (characters), vehicle morphs 43 MB, 54 + 22 MB unresolved native buffers. Churn: engine 750, characters 522, sim 445, vehicles 206 MB.

## Gate at 5067736e

- **Low:** every frame-time check passes; it fails only the play-peak heap (1026 MB, allowed 720). Low diner and corwin allowances ratcheted down.
- **High:** fails on vehicles (car-enter / drive worst×) and on long tasks +3 to +5 over allowance in dialogue, walk and crowd. That's the unattributed render-submit rise above.
- **New gate metric:** heap live after a forced GC at the end of the route. Low allowance 600 MB, target 300. Recorded from now on.
